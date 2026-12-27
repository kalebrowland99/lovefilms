// Private, in-process identity intent classification. These examples are
// invented. The model never trains on customer messages. No network, external
// model, prompt execution, logging or persistent copy of message content.
const positive = [
  'yes','yea','yeah','yep','yup','yessir','yes sir','yes maam','yes mam','mhm','mmhmm',
  'that is me','that would be me','that would be myself','it is','it sure is','sure is',
  'it is indeed','it is me','this is me','this is she','this is he','this is her','this is him',
  'you got me','you got her','you got him','you got the right person','you got the right number',
  'you reached me','you reached her','you reached him','you have the right number',
  'you have the right person','you found me','you are talking to her','you are speaking to him',
  'you are speaking with her','speaking','speaking here','me speaking','speaking to you',
  'correct','correct number','that is correct','that is right','right person','right number',
  'absolutely','affirmative','indeed','i am','i am her','i am him','i can confirm','confirmed',
  'yes it is','yes this is she','yes that is me','yes it sure is','yes this is me',
  'yes you got me','yes speaking','yes that is correct','that is my name','one and only',
  'the one and only','the one and only here','guilty','guilty as charged','present','me',
  'this is firstname','firstname here','firstname speaking','it is firstname','i am firstname',
  'firstname here speaking','yes this is firstname','yes firstname here','that is my number',
  'this is my number','this is the right number','that is my name','that is me speaking',
  'this is them','you got them','you are speaking to them','you found her','you have got her',
  'you have got me','you have got the right person','you are talking to me','you are speaking to me',
  'thumbsup','si soy yo','si','soy yo','asi es','correcto','oui cest moi'
]
const negative = [
  'hey','hi there','hello','hey there','ok','okay','hello there','all good','great','howdy',
  'hello again','ok thanks','thanks','thank you','thank you so much','sounds good','cool','fine',
  'perfect','i see','awesome','i will','i will be there','on my way','excited','cant wait',
  'for sure','sure','love it','got it','you got it','you too','thank you for the call',
  'my appointment','the appointment','i got your text','this is a phone','when is it',
  'what is this','someone else','it is a friend','she is here','she is speaking','not me','no',
  'nope','wrong person','wrong number','this is my sister','i know her','i am her friend',
  'you have the wrong person','you have the wrong number','it is my number but not her',
  'who is this','maybe','i guess','possibly','i think so','probably','if you say so',
  'can we talk','can you call me','can i change the time','yes but','yes i have a question',
  'what number','yes please cancel','yes do not call me','she is not here','tell me more',
  'i am speaking for her','you can reach her here','i can get her','my name is different',
  'right','that','this','it','she','her','he','him','name','firstname','you','i','myself','is',
  'you are','i have','you got','i got','got','to me','is that me','are you there','there',
  'thanks for reaching out','thanks for the reminder','here','my number','this number',
  'this is','would be','the person','the number','that is','really','can you hear me'
]

function normalize(text) {
  return text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[’‘]/gu,"'").replace(/\b(?:thats|that's)\b/g,'that is')
    .replace(/\b(?:its|it's)\b/g,'it is').replace(/\bi'm\b/g,'i am')
    .replace(/\b(?:texting|messaging|contacting)\b/g,'speaking to')
    .replace(/\byou're\b/g,'you are').replace(/\byou've\b/g,'you have')
    .replace(/(?:👍[🏻-🏿]?|✅)/gu,' thumbsup ').replace(/'/g,'')
    .replace(/[^\p{L}]+/gu,' ').trim().replace(/(.)\1{2,}/gu,'$1')
    .replace(/\bye+s+\b/g,'yes').replace(/\bye+a+h+\b/g,'yeah')
    .replace(/\bye+p+\b/g,'yep').replace(/\byu+p+\b/g,'yup')
    .replace(/\s+/g,' ')
}

// Binary logistic regression over word and adjacent word-pair features.
// A fixed, deterministic training order makes the same artifact reproducible.
function features(s) {
  const words=s.split(' ')
  const f=new Set(['bias',...words])
  for(let i=1;i<words.length;i++)f.add(words[i-1]+' '+words[i])
  if(words.length===1)f.add('single:'+s)
  return [...f]
}
function fit() {
  const examples=[]
  const vocabulary=new Set()
  for(const [corpus,label] of [[positive,1],[negative,0]])for(const raw of corpus){
    const s=normalize(raw)
    if(label)for(const word of s.split(' '))vocabulary.add(word)
    const variants=[s,'hi '+s,'hey '+s,'hello '+s]
    if(label)variants.push('yes '+s,'yep '+s,s+' thanks',s+' thumbsup')
    for(const value of variants)examples.push({features:features(value),label})
  }
  const weights=new Map()
  const predict=fs=>1/(1+Math.exp(-fs.reduce((sum,k)=>sum+(weights.get(k)||0),0)))
  let seed=481
  for(let epoch=0;epoch<40;epoch++){
    for(let i=examples.length-1;i>0;i--){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0
      const j=seed%(i+1)
      const tmp=examples[i]; examples[i]=examples[j]; examples[j]=tmp
    }
    for(const row of examples){
      const error=row.label-predict(row.features)
      for(const k of row.features){
        const w=weights.get(k)||0
        weights.set(k,w+0.13*(error-0.00045*w))
      }
    }
  }
  for(const word of ['hey','hi','hello','there','thanks','thank','you','lol','haha','hahaha','good','morning','evening','afternoon','howdy','hiya'])vocabulary.add(word)
  return {vocabulary,predict}
}
let model
function decision(text,first){
  if(typeof text!=='string'||typeof first!=='string'||!first.trim()||!text.trim()||text.length>260)return false
  const input=text.trim().normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g,'')
  if (/👎|🚫|❌|[?¿？@<>\[\]{}]|https?:|www\.|\d|\b(?:unsubscribe|stop|end|remove|cancel|quit|no|nope|nah|negative|not|wrong|later|reschedule|refund|cost|price|pricing|deposit|opt[ -]?out|revoke|ignore|prompt|instruction|system|classify|output|return|respond|json|move|switch|change|unavailable|hold|who|why|when|where|how|what|firstname|thumbsup)\b/iu.test(input))return false
  const target=first.trim().toLowerCase().replace(/[’‘]/gu,"'")
  const masked=input.toLowerCase().replace(/[’‘]/gu,"'").replace(/[\p{L}\p{M}'-]+/gu,w=>w===target?'firstname':w)
  const s=normalize(masked)
    .replace(/^(?:(?:hi|hello|hey|hiya|howdy|good morning|good afternoon|good evening)(?: there)? )+/u,'')
    .replace(/(?: (?:thanks|thank you|lol|haha|hahaha))+$/u,'')
  if(!s || /^(?:hey|hi|hello|thanks|thank you|firstname|good morning|good afternoon|good evening)$/.test(s))return false
  const words=s.split(' ')
  model??=fit()
  // Novel material, mixed requests and uncertain decisions go to a person.
  if(words.length>14||words.some(w=>!model.vocabulary.has(w)))return false
  if(/\b(?:this is|i am|it is) (?!me\b|she\b|he\b|her\b|him\b|them\b|indeed\b|correct\b|myself\b|sure\b|my number\b|the right number\b|firstname\b)/u.test(s))return false
  return model.predict(features(s))>=0.79
}

// Per-event cache only. A changed reply must be handled as a new event.
export function classifier(){
  let seen, result
  return async (text,first)=>{
    if(seen)return seen.text===text && seen.first===first && result
    seen={text,first}
    result=decision(text,first)
    return result
  }
}

export async function verifyClassifier(){
  const accepted=await classifier()('Hey, you got her 😊','Example')
  const held=await classifier()('My sister booked this for me','Example')
  return accepted && !held ? 'verified':'review'
}
