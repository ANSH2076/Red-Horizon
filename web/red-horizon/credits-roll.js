// Pixel positions and seconds are presentation rules, independent of mission state.
export const CREATOR_CREDITS = Object.freeze([
  {name:'Shreyans',role:'Mission direction, opening and team integration'},
  {name:'Muskaan',role:'Solar panels and tethered exploration'},
  {name:'Aaditya',role:'Ice, water and oxygen systems'},
  {name:'Ansh',role:'Cabin leak, air and heating systems'},
  {name:'Sudarshan',role:'Greenhouse, exploration and Earth return'},
].map(Object.freeze));
export const ATTRIBUTION_CREDITS = Object.freeze([
  {title:'Science and photographs',text:'NASA. Source records and individual photograph credits are collected in Sources / Citations.',href:'./CITATIONS.md',link:'Sources / Citations'},
  {title:'Original artwork, story and sound',text:'Original crew, outpost artwork, mission story and procedural equipment audio created for Red Horizon.'},
  {title:'Coding assistance',text:'Codex by OpenAI.'},
  {title:'Typeface',text:'Nunito. Copyright 2014 The Nunito Project Authors. SIL Open Font License 1.1.',href:'./fonts/OFL.txt',link:'Read the font license'},
].map(Object.freeze));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createCreditsRoll({distance=0,reducedMotion=false}={}){
  return {position:0,distance:Number.isFinite(distance)?Math.max(0,distance):0,paused:Boolean(reducedMotion),fast:false,completed:false};
}
export function updateCreditsRoll(roll,dt){
  if(roll.completed||roll.paused||!Number.isFinite(dt)||dt<=0)return roll;
  return stepCreditsRoll(roll,Math.min(dt,1)*32*(roll.fast?4:1));
}
export function stepCreditsRoll(roll,pixels){
  if(roll.completed||!Number.isFinite(pixels))return roll;
  roll.position=clamp(roll.position+pixels,0,roll.distance);
  if(roll.position>=roll.distance)roll.completed=true;
  return roll;
}
export function skipCreditsRoll(roll){roll.position=roll.distance;roll.completed=true;return roll;}
