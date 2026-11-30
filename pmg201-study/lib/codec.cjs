const sharp=require('sharp');
// Every import is a different image. Avoid keeping native file handles and
// decoded-image caches alive on Windows; PNG HTTP responses have a bounded cache.
sharp.cache(false);
module.exports=sharp;
