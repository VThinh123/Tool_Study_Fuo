param([Parameter(Mandatory=$true)][string]$ManifestPath,[int]$Limit=0,[switch]$RefreshBounds)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Storage.Streams.IRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapEncoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Globalization.Language,Windows.Globalization,ContentType=WindowsRuntime]
$asTask=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'} | Select-Object -First 1
function Await($op,$type){$t=$asTask.MakeGenericMethod($type).Invoke($null,@($op));$t.GetAwaiter().GetResult()}
$actionTask=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq 'AsTask' -and !$_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction'} | Select-Object -First 1
function AwaitAction($op){$t=$actionTask.Invoke($null,@($op));$t.GetAwaiter().GetResult()}
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('en-US'))
if(!$engine){throw 'Windows OCR English (en-US) is not installed.'}
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public class ShotLayout {
 public int Side, Top, Bottom, Left; public bool Screenshot; public int[] Ink, Frame; public int[][] Rows;
 public static ShotLayout Read(Bitmap im) {
  var d=im.LockBits(new Rectangle(0,0,im.Width,im.Height),ImageLockMode.ReadOnly,PixelFormat.Format24bppRgb);
  try {
   var a=new byte[d.Stride*im.Height];Marshal.Copy(d.Scan0,a,0,a.Length);int w=im.Width,h=im.Height,str=d.Stride;
   Func<int,int,bool> white=(x,y)=>{int p=y*str+x*3;return a[p]>230&&a[p+1]>230&&a[p+2]>230;};
   Func<int,int,bool> dark=(x,y)=>{int p=y*str+x*3;return a[p]<165&&a[p+1]<165&&a[p+2]<165;};
   int side=w,run=0;
   for(int x=w/2;x<w;x++){int n=0;for(int y=10;y<=130&&y<h;y+=20)if(white(x,y))n++;bool yes=n>=4;run=yes?run+1:0;if(run>=8){side=x-7;break;}}
   bool screenshot=side>w*.55&&side<w*.96;
   int top=0,bottom=h,left=0;
   if(screenshot){
    for(int y=Math.Min(90,h/10);y<h*.83;y++){int n=0,total=0;for(int x=10;x<side-10;x+=25){total++;if(white(x,y))n++;}if(n>total*.75){if(top==0)top=y;bottom=y+1;}}
    for(int x=side/5;x<side*.7;x++){int n=0,total=0;for(int y=top+20;y<bottom-20;y+=16){int p=y*str+x*3;total++;if(a[p+2]>170&&a[p+1]<150&&a[p]<150)n++;}if(total>0&&n>total*.7){left=x+12;break;}}
   }
   int x0=left>0?left:Math.Min(35,w/30),x1=screenshot?side-Math.Min(90,side/12):w;
   int y0=top+(left>0?8:Math.Min(42,h/25)),y1=screenshot?Math.Min(bottom-70,(int)(h*.77)):h;
   if(y1<=y0){y0=0;y1=h;}
   int il=x1,ir=x0,it=y1,ib=y0;
   for(int y=y0;y<y1;y++)for(int x=x0;x<x1;x++){if(screenshot&&x<240&&y>bottom-180)continue;if(screenshot&&x<70&&Math.Abs(y-h*.487)<36)continue;if(dark(x,y)){il=Math.Min(il,x);ir=Math.Max(ir,x);it=Math.Min(it,y);ib=Math.Max(ib,y);}}
   int[] ink=ir>il?new int[]{Math.Max(x0,il-12),Math.Max(y0,it-12),Math.Min(x1,ir+20)-Math.Max(x0,il-12)+1,Math.Min(y1,ib+20)-Math.Max(y0,it-12)+1}:new int[]{x0,y0,Math.Max(1,x1-x0),Math.Max(1,y1-y0)};
   var rows=new List<int[]>();
   if(screenshot){
    int start=-1,last=-1;int sx=side+Math.Max(55,(w-side)/8);
    for(int y=Math.Min(220,h/5);y<h-140;y++){int n=0;for(int x=sx;x<w-20;x++)if(dark(x,y))n++;
     if(n>=2){if(start<0)start=y;last=y;}else if(start>=0&&y-last>5){if(last-start>=4)rows.Add(new int[]{Math.Max(0,start-2),last-start+5});start=-1;}
    }
    if(start>=0&&last-start>=4)rows.Add(new int[]{Math.Max(0,start-2),last-start+5});
   }
   int fx=screenshot?left:0,fy=screenshot?top:0,fw=screenshot?side-fx-8:w,fh=screenshot?bottom-top:h;
   return new ShotLayout{Side=side,Top=top,Bottom=bottom,Left=left,Screenshot=screenshot,Ink=ink,Frame=new int[]{fx,fy,Math.Max(1,fw),Math.Max(1,fh)},Rows=rows.ToArray()};
  }finally{im.UnlockBits(d);}
 }
}
'@
$manifest=Get-Content -LiteralPath $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
$out=Join-Path (Split-Path $ManifestPath -Parent) 'ocr'
[IO.Directory]::CreateDirectory($out)|Out-Null
$temp=Join-Path $out 'working.png'
function OcrFile([string]$p,[double]$scale=1,[double]$ox=0,[double]$oy=0){
 $f=Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($p)) ([Windows.Storage.StorageFile])
 $s=Await ($f.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
 try{$de=Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($s)) ([Windows.Graphics.Imaging.BitmapDecoder]);$b=Await ($de.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap]);try{$r=Await ($engine.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult]);return @($r.Lines|ForEach-Object{@{text=$_.Text;words=@($_.Words|ForEach-Object{@{t=$_.Text;x=$_.BoundingRect.X/$scale+$ox;y=$_.BoundingRect.Y/$scale+$oy;w=$_.BoundingRect.Width/$scale;h=$_.BoundingRect.Height/$scale}})}})}finally{$b.Dispose()}}finally{$s.Dispose()}
}
function OcrRegion($img,$rect,[double]$scale){
 $c=[Drawing.Bitmap]::new([int]($rect.Width*$scale),[int]($rect.Height*$scale));$g=[Drawing.Graphics]::FromImage($c)
 try{$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic;$g.DrawImage($img,[Drawing.Rectangle]::new(0,0,$c.Width,$c.Height),$rect,[Drawing.GraphicsUnit]::Pixel);$c.Save($temp,[Drawing.Imaging.ImageFormat]::Png)}finally{$g.Dispose();$c.Dispose()}
 return @(OcrFile $temp $scale $rect.X $rect.Y)
}
$files=@($manifest.items|Where-Object {$_.kind -eq 'question'})
if($Limit -gt 0){$files=@($files|Select-Object -First $Limit)}
$i=0
foreach($entry in $files){
 $i++;$dest=Join-Path $out ($entry.index.ToString()+'.json')
 $cached=$null
 if(Test-Path -LiteralPath $dest){$cached=Get-Content -LiteralPath $dest -Encoding UTF8 -Raw|ConvertFrom-Json;if($cached.recognizerVersion -eq 3 -and !$RefreshBounds){Write-Output ('PROGRESS '+$i+' '+$files.Count);continue}}
 $img=$null
 try{
  $inputPath=if($entry.ocrAbsolute){[string]$entry.ocrAbsolute}else{[string]$entry.absolute}
  try{$img=[Drawing.Bitmap]::new($inputPath)}catch{
   # WebP and other Windows codecs: decode with WinRT and normalize to PNG.
   $f=Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($inputPath)) ([Windows.Storage.StorageFile])
   $s=Await ($f.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
   try{$de=Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($s)) ([Windows.Graphics.Imaging.BitmapDecoder]);$b=Await ($de.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap]);$folder=Await ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($out)) ([Windows.Storage.StorageFolder]);$png=Await ($folder.CreateFileAsync('decoded.png',[Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile]);$os=Await ($png.OpenAsync([Windows.Storage.FileAccessMode]::ReadWrite)) ([Windows.Storage.Streams.IRandomAccessStream]);try{$enc=Await ([Windows.Graphics.Imaging.BitmapEncoder]::CreateAsync([Windows.Graphics.Imaging.BitmapEncoder]::PngEncoderId,$os)) ([Windows.Graphics.Imaging.BitmapEncoder]);$enc.SetSoftwareBitmap($b);AwaitAction ($enc.FlushAsync())}finally{$os.Dispose();$b.Dispose()}}finally{$s.Dispose()}
   $img=[Drawing.Bitmap]::new((Join-Path $out 'decoded.png'))
  }
  if($img.Width -lt 100 -or $img.Height -lt 80){throw 'Image is too small to contain a question.'}
  $layout=[ShotLayout]::Read($img);$b=$layout.Ink
  $frame=@{x=$layout.Frame[0];y=$layout.Frame[1];w=$layout.Frame[2];h=$layout.Frame[3]}
  if($RefreshBounds -and $cached -and $cached.recognizerVersion -eq 3){$cached.crop=@{x=$b[0];y=$b[1];w=$b[2];h=$b[3]};$cached|Add-Member -NotePropertyName frameCrop -NotePropertyValue $frame -Force;$cached|ConvertTo-Json -Depth 9 -Compress|Set-Content -LiteralPath $dest -Encoding UTF8;Write-Output ('PROGRESS '+$i+' '+$files.Count);continue}
  $rect=[Drawing.Rectangle]::new($b[0],$b[1],$b[2],$b[3])
  $scale=[Math]::Min(2,[Math]::Min(2500/$rect.Width,2500/$rect.Height))
  $main=@(OcrRegion $img $rect $scale)
  $side=@();$answerRows=@();$evidence=$null
  if($layout.Screenshot){
   $sy=[Math]::Min(145,[int]($img.Height/10));$sh=[Math]::Max(1,$img.Height-$sy-140);$sw=$img.Width-$layout.Side-10
   $sr=[Drawing.Rectangle]::new($layout.Side+5,$sy,$sw,$sh);$ss=[Math]::Min(2,2500/$sh)
   $side=@(OcrRegion $img $sr $ss)
   $evidence=@{x=$sr.X;y=$sr.Y;w=$sr.Width;h=$sr.Height}
   # Prefix isolated letters so Windows OCR does not drop single A/B/C answers.
   $rs=@($layout.Rows);$sx=$layout.Side+[Math]::Max(55,[int](($img.Width-$layout.Side)/8));$rw=$img.Width-$sx-20;$step=56
   for($batch=0;$batch -lt $rs.Count;$batch+=40){
    $take=[Math]::Min(40,$rs.Count-$batch);$sheet=[Drawing.Bitmap]::new($rw*2+180,$step*$take);$g=[Drawing.Graphics]::FromImage($sheet);$font=[Drawing.Font]::new('Arial',22,[Drawing.FontStyle]::Regular,[Drawing.GraphicsUnit]::Pixel)
    try{$g.Clear([Drawing.Color]::White);$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
     for($j=0;$j -lt $take;$j++){$row=$rs[$batch+$j];$rh=[Math]::Min(24,$row[1]);$g.DrawString('Text ',$font,[Drawing.Brushes]::Black,4,($j*$step+4));$g.DrawImage($img,[Drawing.Rectangle]::new(170,$j*$step+4,$rw*2,$rh*2),[Drawing.Rectangle]::new($sx,$row[0],$rw,$rh),[Drawing.GraphicsUnit]::Pixel)}
     $sheet.Save($temp,[Drawing.Imaging.ImageFormat]::Png)
    }finally{$g.Dispose();$font.Dispose();$sheet.Dispose()}
    $got=@(OcrFile $temp)
    foreach($line in $got){$j=[int][Math]::Floor($line.words[0].y/$step);if($j -ge 0 -and $j -lt $take){$body=($line.text -replace '^\s*Text\s*[:;]?\s*','').Trim();if($body -match '^[A-Ha-h][A-Ha-h\s,;/&.+-]{0,14}$'){$answerRows+=@{text=$body;y=$rs[$batch+$j][0]}}}}
   }
  }
  $instructions=@()
  if($layout.Left -gt 100){$ir=[Drawing.Rectangle]::new(20,$layout.Top+5,$layout.Left-35,[Math]::Min(135,$layout.Bottom-$layout.Top-10));$instructions=@(OcrRegion $img $ir 1.5)}
  $space=if($entry.asset){'asset'}else{'source'}
  @{recognizerVersion=3;coordinateSpace=$space;index=$entry.index;width=$img.Width;height=$img.Height;main=$main;instructions=$instructions;side=$side;answerRows=$answerRows;crop=@{x=$b[0];y=$b[1];w=$b[2];h=$b[3]};frameCrop=$frame;evidenceCrop=$evidence;screenshot=$layout.Screenshot} | ConvertTo-Json -Depth 9 -Compress | Set-Content -LiteralPath $dest -Encoding UTF8
 }catch{
  @{index=$entry.index;error=$_.Exception.Message} | ConvertTo-Json -Compress | Set-Content -LiteralPath $dest -Encoding UTF8
 }finally{if($img){$img.Dispose()}}
 Write-Output ('PROGRESS '+$i+' '+$files.Count)
}
