#version 300 es
precision highp float;
uniform sampler2D plate;
uniform vec2 size, pointer, scale;
uniform float time, pressure, density, anchor;
out vec4 color;
float noise(vec2 p){
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float stroke(float phase,float width){
 float d=abs(fract(phase)-.5);
 float aa=clamp(.48*fwidth(phase),.025,.26);
 return smoothstep(-aa,aa,width*.5-d)*smoothstep(0.,.16,width);
}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
 vec2 uv=p/size;
 vec2 delta=(p-pointer*size)/size.y;
 float r=length(delta);
 float ink=pressure*exp(-r*r*48.);
 vec2 flow=vec2(sin(29.*delta.y+time*2.),cos(27.*delta.x-time*1.6));
 vec2 st=(uv-vec2(anchor,.48))*scale+vec2(.55,.583);
 st+=.003*ink*flow;
 vec2 tex=vec2(1.-st.x,st.y);
 float l=texture(plate,tex).r;
 float grain=noise(p);
 vec2 q=st*vec2(2050.,1270.);
 float bend=1.5*sin(q.x*.026+sin(q.y*.04))+1.9*sin(q.y*.019+time*.24)
            +.45*sin(q.y*.083+q.x*.061)+.38*(grain-.5);
 q+=bend+2.6*flow*ink+.38*sin(time*.8+q.yx*.035);
 float v=clamp(l+.08*(grain-.5)+.055*ink*sin(60.*r-time*3.),0.,1.);
 float a=stroke((q.y+.35*q.x+12.*sin(q.x*.009+q.y*.004)+l*1.4)*density,v*1.03);
 float b=stroke((q.x-.59*q.y+9.*cos(q.y*.014)+2.*l)*density*1.12,smoothstep(.15,.98,v)*.69);
 float c=stroke((q.y-.65*q.x+bend)*density*.81,smoothstep(.46,1.,v)*.68);
 float white=1.-(1.-a)*(1.-b)*(1.-c);
 white=mix(white,v,.19)*(.84+.23*grain);
 color=vec4(vec3(.026)+vec3(1.,.969,.905)*white,1.);
}
