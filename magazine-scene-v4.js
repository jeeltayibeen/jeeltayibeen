/* One perspective 3D scene. The wall and carpet are textured planes in the
   same world; camera motion never swaps background photographs. */
(() => {
  const canvas = document.getElementById('room-scene');
  const gl = canvas.getContext('webgl', {alpha:false, antialias:true, powerPreference:'low-power'});
  const fallback = {move: (value,duration=1400) => new Promise(r=>setTimeout(r,duration)), ready:false};
  window.MagazineScene=fallback;
  if(!gl)return;
  const vertex=`
attribute vec3 aPosition;
attribute vec2 aUV;
uniform mat4 uMatrix;
varying vec2 vUV;
varying vec3 vWorld;
void main(){vUV=aUV;vWorld=aPosition;gl_Position=uMatrix*vec4(aPosition,1.0);}
`;
  const fragment=`
precision mediump float;
uniform sampler2D uTexture;
uniform sampler2D uRoomPhoto;
uniform sampler2D uFurnitureMask;
uniform float uWallSurface;
uniform vec3 uTint;
uniform float uRugSurface;
varying vec2 vUV;
varying vec3 vWorld;
float segmentDistance(vec2 p,vec2 a,vec2 b){vec2 v=b-a;float h=clamp(dot(p-a,v)/dot(v,v),0.0,1.0);return length(p-a-v*h);}
void main(){
 vec3 col=texture2D(uTexture,vUV).rgb*uTint;
 if(uWallSurface>0.5){
  // Remove the furniture from the wall texture. The furniture geometry is
  // rendered in front of it; any newly revealed area is warm plaster.
  float covered=texture2D(uFurnitureMask,vUV).r;
  if(covered>.005){
   // Pull the revealed wall/curtain down from the closest original pixel
   // above the cutout, preserving the existing lighting and colour.
   vec2 cleanUV=vUV;
   for(int i=0;i<34;i++){
    if(texture2D(uFurnitureMask,cleanUV).r<.03)break;
    cleanUV.y=max(.005,cleanUV.y-.012);
   }
   vec3 plaster=texture2D(uRoomPhoto,cleanUV).rgb;
   plaster*=1.0-.12*smoothstep(0.0,.22,vUV.y-cleanUV.y);
   col=mix(col,plaster,covered);
  }
 }
 if(uRugSurface>0.5){
  // Use the room photograph itself as a projective ground texture. As
  // the camera moves beyond the photographed foreground, reflect the rug
  // along its natural weave rather than crossfading a second rug pattern.
  float centerV=.718-1.55*.718/5.45;
  float deltaV=.718-centerV;
  float edgeZ=2.45-7.35*deltaV/(.985-centerV);
  float z=vWorld.z;
  float extend=max(0.0,z-edgeZ);
  // The reflected continuation is stretched gradually to avoid a hard fold.
  float sourceZ=z<=edgeZ?z:edgeZ-extend*.68;
  float scale=7.35/max(.05,2.45-sourceZ);
  float sideCorrection=mix(1.0,.85,smoothstep(-3.3,-1.25,z));
  vec2 photoUV=vec2(.5+(vWorld.x/13.6)*scale*sideCorrection,centerV+deltaV*scale);
  float u=photoUV.x;
  // A mirrored edge gives a continuous extension outside the photograph;
  // it avoids smearing the last texel into streaks at wide camera angles.
  u=1.0-abs(mod(u,2.0)-1.0);
  vec2 projectedUV=vec2(u,clamp(photoUV.y,0.0,.985));
  vec3 photographed=texture2D(uRoomPhoto,projectedUV).rgb;
  // The original photo contains furniture pixels in its floor region.
  // Replace only those pixels with carpet; separate solid-depth furniture
  // surfaces above the floor occlude the carpet naturally.
  float furniture=texture2D(uFurnitureMask,projectedUV).r;
  vec3 cleanRug=texture2D(uTexture,vUV).rgb*vec3(1.02,1.08,1.12);
  photographed=mix(photographed,cleanRug,furniture);
  vec2 ground=vWorld.xz;
  float couchShadow=(1.0-smoothstep(.02,.38,segmentDistance(ground,vec2(-3.0,-2.6),vec2(-.92,-4.55))))*.20;
  float cabinetShadow=(1.0-smoothstep(.03,.46,segmentDistance(ground,vec2(-3.75,-1.59),vec2(-3.2,-2.35))))*.27;
  photographed*=1.0-max(couchShadow,cabinetShadow);
  // Retain the photograph's layout and use only the close-up rug's
  // fine-grained detail, never its different printed medallion pattern.
  vec3 detail=texture2D(uTexture,vUV).rgb;
  vec3 soft=(
   texture2D(uTexture,vUV+vec2(.0035,.0)).rgb+
   texture2D(uTexture,vUV-vec2(.0035,.0)).rgb+
   texture2D(uTexture,vUV+vec2(.0,.006)).rgb+
   texture2D(uTexture,vUV-vec2(.0,.006)).rgb
  )*.25;
  float amount=.43*smoothstep(-4.8,-2.0,z);
  col=clamp(photographed+(detail-soft)*amount,0.0,1.0);
 }
 gl_FragColor=vec4(col,1.0);
}
`;
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
  function program(){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p}
  const p=program();gl.useProgram(p);
  const ap=gl.getAttribLocation(p,'aPosition'),au=gl.getAttribLocation(p,'aUV'),um=gl.getUniformLocation(p,'uMatrix'),ut=gl.getUniformLocation(p,'uTexture'),uc=gl.getUniformLocation(p,'uTint'),ur=gl.getUniformLocation(p,'uRoomPhoto'),uf=gl.getUniformLocation(p,'uRugSurface'),uw=gl.getUniformLocation(p,'uWallSurface'),umask=gl.getUniformLocation(p,'uFurnitureMask');
  gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(au);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.47,.30,.18,1);gl.uniform1i(ut,0);gl.uniform1i(ur,1);gl.uniform1i(umask,2);
  function texture(source){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    if(source instanceof Uint8Array)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;
  }
  const load=url=>new Promise((resolve,reject)=>{let img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url});
  const surfaces=[];let roomPhoto=null,furnitureMask=null;
  function quad(points,tex,tint=[1,1,1],v1=1,rugSurface=false,wallSurface=false){const uv=[[0,0],[1,0],[1,v1],[0,v1]],a=[];for(const k of [0,1,2,0,2,3])a.push(...points[k],...uv[k]);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);surfaces.push({b,tex,tint,rugSurface,wallSurface,count:6});}
  // Image coordinates are measured on the original asset at 1254 x 706.
  // Each point is back-projected onto a separate furniture surface, at a
  // world-space depth, rather than being painted onto the horizontal rug.
  const refW=1254,refH=706;
  function photoVertex(x,y,z){
    const u=x/refW,v=y/refH,d=(2.45-z)/7.35;
    return [(u-.5)*13.6*d,1.55+((.718-v)*5.45/.718-1.55)*d,z,u,v];
  }
  const lerpDepth=(x,a,b,z0,z1)=>z0+(z1-z0)*Math.max(0,Math.min(1,(x-a)/(b-a)));
  function triangulate(poly){
    // Ear clipping preserves the photographed outline even at concave bends.
    const ids=poly.map((_,i)=>i),out=[];
    const area=poly.reduce((a,p,i)=>{const q=poly[(i+1)%poly.length];return a+p[0]*q[1]-q[0]*p[1]},0);
    if(area<0)ids.reverse();
    const cross2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const inside=(p,a,b,c)=>cross2(a,b,p)>=-1e-5&&cross2(b,c,p)>=-1e-5&&cross2(c,a,p)>=-1e-5;
    let watchdog=0;
    while(ids.length>3&&watchdog++<poly.length*poly.length){
      let clipped=false;
      for(let k=0;k<ids.length;k++){
        const ia=ids[(k+ids.length-1)%ids.length],ib=ids[k],ic=ids[(k+1)%ids.length];
        if(cross2(poly[ia],poly[ib],poly[ic])<=1e-5)continue;
        if(ids.some(j=>j!==ia&&j!==ib&&j!==ic&&inside(poly[j],poly[ia],poly[ib],poly[ic])))continue;
        out.push(ia,ib,ic);ids.splice(k,1);clipped=true;break;
      }
      if(!clipped)break;
    }
    if(ids.length===3)out.push(...ids);
    if(!out.length){for(let i=1;i<poly.length-1;i++)out.push(0,i,i+1);}
    return out;
  }
  function furnitureSurface(points,depth,tex,maskCtx){
    const ids=triangulate(points),vertices=points.map(p=>photoVertex(p[0],p[1],p.length>2?p[2]:depth(p[0],p[1])));
    const data=[];for(const i of ids)data.push(...vertices[i]);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    surfaces.push({b,tex,tint:[1,1,1],rugSurface:false,wallSurface:false,count:ids.length});
    maskCtx.beginPath();points.forEach((p,i)=>i?maskCtx.lineTo(p[0],p[1]):maskCtx.moveTo(p[0],p[1]));maskCtx.closePath();maskCtx.fill();
  }
  function buildFurniture(tex){
    const mask=document.createElement('canvas');mask.width=refW;mask.height=refH;
    const c=mask.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,refW,refH);c.fillStyle='#fff';
    const add=(points,depth)=>furnitureSurface(points,depth,tex,c);
    // Long sofa: separate back cushions, sitting surface and vertical front apron.
    const sofaBack=x=>lerpDepth(x,204,497,-3.70,-4.82);
    const sofaFront=x=>lerpDepth(x,229,548,-2.50,-4.63);
    add([[203,384],[253,374],[303,374],[350,380],[386,372],[486,373],[497,386],[497,451],[469,466],[229,503],[206,468]],sofaBack);
    add([[229,503,-3.79],[469,466,-4.72],[497,451,-4.82],[536,457,-4.70],[548,469,-4.63],[535,485,-4.54],[229,512,-2.50]],()=>-4);
    add([[229,512],[535,485],[548,469],[548,500],[527,507],[232,578]],sofaFront);
    // Wooden television cabinet, in front of the couch.
    const cabinet=x=>lerpDepth(x,83,231,-1.47,-2.55);
    add([[0,413,-2.2],[83,418,-1.47],[83,628,-1.47],[0,570,-2.2]],()=>-2);
    add([[0,399,-2.25],[201,394,-2.70],[229,410,-2.55],[83,418,-1.47],[0,413,-2.2]],()=>-2);
    add([[83,418],[229,410],[231,591],[83,628]],cabinet);
    // The lace cloth and CRT screen have their own in-front planes.
    add([[0,407,-2.18],[82,409,-1.46],[229,404,-2.51],[229,439,-2.51],[206,444,-2.4],[83,435,-1.46],[80,477,-1.46],[45,469,-1.62],[0,449,-2.18]],()=>-2);
    const tvFront=x=>lerpDepth(x,79,202,-1.88,-2.73);
    add([[5,266,-2.64],[45,234,-2.7],[79,239,-1.88],[79,399,-1.88],[5,402,-2.64]],()=>-2.4);
    add([[79,239],[198,253],[203,400],[79,399]],tvFront);
    add([[45,234,-2.7],[98,233,-2.63],[198,249,-2.75],[198,253,-2.73],[79,239,-1.88]],()=>-2.6);
    // Right bookshelf; its lower feet overlap the floor rather than being
    // baked into a carpet image.
    const shelf=x=>lerpDepth(x,1128,1254,-3.75,-2.43);
    add([[1128,65],[1175,38],[1254,0],[1254,585],[1200,569],[1128,557]],shelf);
    // A near foreground upholstered arm is also above the carpet.
    add([[0,529,-.9],[43,545,-.95],[69,576,-.88],[76,607,-.72],[130,625,-.65],[213,660,-.52],[258,706,-.41],[0,706,-.36]],()=>-.6);
    // Expand the furniture mask by a very small border so that none of the
    // old furniture texture bleeds through from below the raised models.
    const clean=document.createElement('canvas');clean.width=refW;clean.height=refH;
    const d=clean.getContext('2d');d.fillStyle='#000';d.fillRect(0,0,refW,refH);d.filter='blur(1px)';d.drawImage(mask,0,0);d.filter='none';return texture(clean);
  }
  const normalize=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  function view(eye,pitch,yaw){const forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],z=forward.map(x=>-x),x=normalize(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
  function projection(aspect,fov){const f=1/Math.tan(fov/2),n=.07,far=40;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]);}
  function multiply(a,b){const r=new Float32Array(16);for(let c=0;c<4;c++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)r[c*4+row]+=a[k*4+row]*b[c*4+k];return r;}
  let pose=0,ready=false,anim=0;
  function resize(){const scale=Math.min(devicePixelRatio||1,1.8);const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);}
  function draw(){if(!ready)return;resize();gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const t=pose,eye=[-.05+.80*t,1.55+1.02*t,2.45-4.70*t],pitch=.035-1.52*t,yaw=-.015*(1-t);
    const aspect=canvas.width/canvas.height,fov=(49+3*t)*Math.PI/180,mat=multiply(projection(aspect,fov),view(eye,pitch,yaw));gl.uniformMatrix4fv(um,false,mat);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,roomPhoto);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,furnitureMask);gl.activeTexture(gl.TEXTURE0);
    for(const s of surfaces){gl.bindBuffer(gl.ARRAY_BUFFER,s.b);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(au,2,gl.FLOAT,false,20,12);gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.uniform3fv(uc,s.tint);gl.uniform1f(uf,s.rugSurface?1:0);gl.uniform1f(uw,s.wallSurface?1:0);gl.drawArrays(gl.TRIANGLES,0,s.count);}
  }
  function move(value,duration=1550){cancelAnimationFrame(anim);if(!ready){pose=value;return fallback.move(value,duration)}const start=pose,t0=performance.now();return new Promise(resolve=>{
    if(!duration){pose=value;draw();resolve();return;}
    function step(now){let u=Math.min(1,(now-t0)/duration);const ease=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;pose=start+(value-start)*ease;draw();if(u<1)anim=requestAnimationFrame(step);else resolve();}anim=requestAnimationFrame(step);
  })}
  window.MagazineScene={move,get ready(){return ready}};
  Promise.all([load('./magazine-assets/room-morning.webp'),load('./magazine-assets/carpet-morning.webp')]).then(([wall,carpet])=>{
    const w=texture(wall),rug=texture(carpet),side=texture(new Uint8Array([177,132,91,255])),floor=texture(new Uint8Array([143,88,47,255]));
    roomPhoto=w;
    // The photograph's upper portion is projected on a vertical wall; the
    // carpet occupies the horizontal ground plane. Both persist as the camera tilts.
    quad([[-6.8,5.45,-4.9],[6.8,5.45,-4.9],[6.8,0,-4.9],[-6.8,0,-4.9]],w,[1,1,1],.718,false,true);
    quad([[-10,-.035,-4.9],[10,-.035,-4.9],[10,-.035,8],[-10,-.035,8]],floor);
    quad([[-6.8,0,-4.9],[6.8,0,-4.9],[6.8,0,2.75],[-6.8,0,2.75]],rug,[1,1,1],1,true);
    quad([[-6.8,5.45,8],[-6.8,5.45,-4.9],[-6.8,0,-4.9],[-6.8,0,8]],side,[.92,.91,.87]);
    quad([[6.8,5.45,-4.9],[6.8,5.45,8],[6.8,0,8],[6.8,0,-4.9]],side,[.75,.72,.69]);
    furnitureMask=buildFurniture(w);
    ready=true;draw();document.documentElement.classList.add('scene-ready');
  }).catch(()=>{canvas.hidden=true});
  addEventListener('resize',draw);document.addEventListener('fullscreenchange',draw);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;document.documentElement.classList.remove('scene-ready');canvas.hidden=true;});
})();
