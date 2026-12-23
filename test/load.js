// loads Matter + core.js into a fresh context
const fs=require('fs'),vm=require('vm');
module.exports=function(){
  const ctx={console};vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(require.resolve('matter-js/build/matter.js'),'utf8')+'\n;this.Matter=Matter;',ctx);
  vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','src','core.js'),'utf8')+'\n;this.Core=Core;',ctx);
  return ctx;
};
