// The two scenes that frame every page, as GLSL fragment shaders: a canopy of
// broad leaves and willow strands hanging from the top edge, and a still pond
// with fallen leaves for the foot. Each is rendered at one fragment per dot and
// ordered-dithered (Bayer 8x8), then scaled up by <DitherBand>.

export type BandKind = 'canopy' | 'pond';

/** Size of one dither dot, in CSS pixels. */
export const DOT: Record<BandKind, number> = { canopy: 2, pond: 3 };

/** Each becomes a `c_<name>` uniform. The pond's leaves share the canopy greens. */
export const PIGMENTS = {
  light: { far: '#aebab1', mid: '#799289', near: '#3c504b', olive: '#868d6f', w1: '#b4cbe0', w2: '#6f97c0', w3: '#3b6190' },
  dark: { far: '#444f4a', mid: '#667c74', near: '#9db5ac', olive: '#9aa181', w1: '#2f465e', w2: '#4f7599', w3: '#93b8d8' },
};

export const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1);
}`;

const HEAD = `#version 300 es
precision highp float;
uniform float u_time, u_sway;
uniform mediump vec2 u_resolution;
uniform vec2 u_css;
uniform vec3 c_far, c_mid, c_near, c_olive, c_w1, c_w2, c_w3;
out vec4 o;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return .5*noise(p)+.3*noise(p*2.03+7.)+.2*noise(p*4.01+3.); }
float b2(vec2 a){ a=floor(a); return fract(a.x/2.+a.y*a.y*.75); }
float b4(vec2 a){ return b2(.5*a)*.25+b2(a); }
float b8(vec2 a){ return b4(.5*a)*.25+b2(a); }
// almond leaf: base at 0, pointing along angle a. returns coverage, shade in s
float almond(vec2 p, float a, float len, float wid, out float s){
  float c=cos(a), sn=sin(a); vec2 q=vec2(c*p.x+sn*p.y, -sn*p.x+c*p.y);
  float t=q.x/len; s=0.;
  if(t<0.||t>1.) return 0.;
  float w=wid*pow(sin(3.14159*t),.8);
  if(abs(q.y)>w) return 0.;
  s = q.y>0. ? .95 : .55; if(abs(q.y)<.9) s=.25;
  return 1.;
}
// css px, origin top-left
vec2 pos(){ vec2 p=gl_FragCoord.xy*u_css/u_resolution; return vec2(p.x, u_css.y-p.y); }
void put(vec3 col, float d, float th){ if(d>th) o=vec4(col,1.); }
float grain(){ return b8(gl_FragCoord.xy)+.008; }
// how far foliage reaches down: short over the middle column, long at the sides
float arch(float x){ return mix(.34,1.08,smoothstep(.08,.48,abs(x/u_css.x-.5))); }
`;

/* willow strands */
const WILLOW = `
void vine(vec2 p, float th, float S, float seed, float maxL, float step_, float len, float wid, vec3 col, float tone, float arched){
  float cell=floor(p.x/S);
  for(float k=-1.; k<=1.; k++){
    float i=cell+k, h=hash(vec2(i,seed));
    float x0=(i+.2+.6*h)*S, L=maxL*(.35+.65*hash(vec2(i,seed+1.)))*mix(1.,arch(x0),arched);
    float wind=u_sway*(sin(u_time*.9+x0*.011)+.35*sin(u_time*2.1+x0*.031+seed));
    float ty=clamp(p.y/L,0.,1.);
    float sx=x0+14.*wind*ty*ty+5.*sin(p.y*.04+h*6.);
    if(p.y>0. && p.y<L && abs(p.x-sx)<1.1) put(col, tone, th);
    float j0=floor(p.y/step_);
    for(float m=-2.; m<=1.; m++){
      float j=j0+m, y=(j+.5)*step_; if(y<0.||y>L) continue;
      float t=y/L, side=mod(j,2.)*2.-1.;
      vec2 base=vec2(x0+14.*wind*t*t+5.*sin(y*.04+h*6.), y);
      float ang=1.5708-side*(.85+.25*hash(vec2(i*7.+j,seed)))+.22*u_sway*sin(u_time*2.4+j*1.7+i);
      float s, sz=1.-.45*t;
      if(almond(p-base, ang, len*sz, wid*sz, s)>0.) { o=vec4(0); put(col, tone*(.45+.6*s), th); }
    }
  }
}`;

/* broad canopy leaves */
const BROADLEAF = `
void layer(vec2 p, float th, float S, float seed, float len, vec3 col, float tone, float amp, float reach, float thin, float arched){
  p.x += amp*u_sway*sin(u_time*.7+p.y*.013+seed)*(p.y/u_css.y+.25);
  vec2 g=floor(p/S);
  for(float i=-2.;i<=2.;i++) for(float j=-2.;j<=2.;j++){
    vec2 c=g+vec2(i,j); float h=hash(c+seed);
    float R=u_css.y*reach*mix(1.,arch(c.x*S),arched);
    float dens=thin*(1.-smoothstep(.05,.85,(c.y*S)/R + (noise(c*.23+seed)-.5)*.9));
    if(h>dens) continue;
    vec2 base=(c+vec2(hash(c+seed+1.),hash(c+seed+2.)))*S;
    float a=1.5708+(hash(c+seed+3.)-.5)*2.6+.3*u_sway*sin(u_time*1.8+h*30.);
    float s; if(almond(p-base,a,len,len*.3,s)>0.){ o=vec4(0); put(col,tone*(.4+.65*s),th); }
  }
}
void haze(vec2 p, float th, float reach){
  float v=(fbm(p*.012+vec2(u_time*.06*u_sway,0))-.3)*(1.-smoothstep(0.,u_css.y*reach,p.y));
  put(c_far, v*1.1, th);
}`;

/* water, rings and floating leaves */
const WATER = `
void water(vec2 p, float th, float ringGain){
  float d=p.y/u_css.y, surf=smoothstep(.05,.45,d+.03*noise(vec2(p.x*.02,u_time*.3)));
  float rings=0.;
  for(float i=0.;i<9.;i++){
    if(i>=max(3.,u_css.x/130.)) break;
    float T=4.+hash(vec2(i,3.))*4., t=u_time/T+hash(vec2(i,5.)), n=floor(t), a=fract(t);
    vec2 c=vec2(hash(vec2(n,i))*u_css.x, u_css.y*(.35+.6*hash(vec2(i,n+9.))));
    float r=length((p-c)*vec2(1.,2.6)), R=a*120.;
    rings+=sin((r-R)*.42)*exp(-pow((r-R)/15.,2.))*(1.-a)*1.4;
  }
  float swell=noise(vec2(p.x*.008-u_time*.08*u_sway, p.y*.09))-.5;
  float v=surf*(.16+.3*d+.5*swell)+rings*surf*ringGain;
  put(v>.62?c_w3:(d>.6?c_w2:c_w1), v, th);
}
void paint(vec3 col, float s, float th){ o=vec4(th < .66+.36*s ? col : c_far, 1.); }
// broad leaf centred on c
void broad(vec2 p, float th, vec2 c, float a, float len, vec3 col){
  vec2 q=(p-c)*vec2(1.,1.2), h=.5*len*vec2(cos(a),sin(a)); float s;
  if(almond(q-vec2(5.,8.)+h,a,len,len*.3,s)>0.) put(c_w3,.6,th);
  if(almond(q+h,a,len,len*.3,s)>0.) paint(col,s,th);
}
vec3 green(float k){ float m=mod(k,3.); return m<1.?c_near:(m<2.?c_mid:c_olive); }
vec2 drift(float k, float speed, float lane){
  float W=u_css.x*1.35, x=mod(u_time*speed*u_sway+hash(vec2(k,7.))*W,W)-60.;
  return vec2(x, u_css.y*lane+3.*sin(u_time*.7+k*2.));
}
float turn(float k){ return u_time*.12*(mod(k,2.)*2.-1.)+k*1.9; }`;

export const FRAGMENT: Record<BandKind, string> = {
  canopy: HEAD + WILLOW + BROADLEAF + `
void main(){ o=vec4(0); vec2 p=pos(); float th=grain();
  float fade=1.-smoothstep(u_css.y*.72,u_css.y,p.y);
  haze(p,th,.6);
  layer(p,th,24.,2., 21., c_far, .8, 8., 1.,1.,1.);
  vine(p,th, 21., 4., u_css.y*.95, 11., 16., 2.8, c_olive, .95*fade, 1.);
  layer(p,th,32.,11.,27., c_mid, .95, 14., .8,1.,1.);
  vine(p,th, 37., 31., u_css.y*1.05, 13., 22., 3.8, c_near, 1.*fade, 1.);
  layer(p+vec2(0,24),th,40.,29.,31., c_near, 1., 20., .7,1.,1.);
}`,
  pond: HEAD + WATER + `
void main(){ o=vec4(0); vec2 p=pos(); float th=grain();
  water(p,th,1.);
  // two small rafts of canopy leaves and a few loners
  float narrow=step(u_css.x,600.);
  for(float r=0.;r<2.-narrow;r++){
    vec2 c=drift(r+11.,4.+r,.5+.3*r);
    for(float k=0.;k<3.;k++) broad(p,th,c+vec2((k-1.)*31.,12.*sin(k*2.4+r)), turn(k+r*3.)*.5+k*2.1, 44.-k*4., green(k+r));
  }
  for(float k=0.;k<3.-2.*narrow;k++) broad(p,th,drift(k,7.+k*2.,.3+.27*k),turn(k),46.,green(k+1.));
  // now and then one falls, lands and rings the water
  float T=8., t=u_time/T, n=floor(t), a=fract(t);
  vec2 land=vec2(u_css.x*(.12+.76*hash(vec2(n,2.))), u_css.y*(.45+.3*hash(vec2(n,4.))));
  if(a<.34){
    float f=a/.34;
    broad(p,th,vec2(land.x+26.*sin(f*7.)*(1.-f), mix(-20.,land.y,f*f*.5+f*.5)), sin(f*9.)*1.3, 46., c_near);
  } else {
    float q=(a-.34)/.66, r=length((p-land)*vec2(1.,2.6));
    for(float w=0.;w<3.;w++){ float R=q*150.-w*16.; if(R>4. && abs(r-R)<2.2) put(c_w3,(1.-q)*1.3,th); }
    broad(p,th,land+vec2(q*22.*u_sway, 2.*sin(u_time)), q*1.4, 46., c_near);
  }
}`,
};
