/** Exact finite decimal arithmetic; only display and ratio outputs become numbers. */
export class Decimal {
 coefficient:bigint;
 scale:number;
 constructor(value:number|bigint=0,scale=0){
  if(typeof value==='bigint'){this.coefficient=value;this.scale=scale;}
  else {
   if(!Number.isFinite(value))throw new Error('數值必須為有限數');
   const [mantissa,exponent='0']=String(value).split('e');
   const fraction=mantissa.split('.')[1]?.length||0;
   this.coefficient=BigInt(mantissa.replace('.',''));this.scale=fraction-Number(exponent);
   if(this.scale<0){this.coefficient*=10n**BigInt(-this.scale);this.scale=0;}
  }
  while(this.scale>0&&this.coefficient%10n===0n){this.coefficient/=10n;this.scale--;}
 }
 add(other:Decimal){const scale=Math.max(this.scale,other.scale);return new Decimal(this.coefficient*10n**BigInt(scale-this.scale)+other.coefficient*10n**BigInt(scale-other.scale),scale);}
 sub(other:Decimal){return this.add(new Decimal(-other.coefficient,other.scale));}
 mul(other:Decimal){return new Decimal(this.coefficient*other.coefficient,this.scale+other.scale);}
 percent(rate:number){return this.mul(new Decimal(rate)).dividePowerOfTen(2);}
 dividePowerOfTen(places:number){return new Decimal(this.coefficient,this.scale+places);}
 round(places=2){
  if(this.scale<=places)return this;
  const divisor=10n**BigInt(this.scale-places),negative=this.coefficient<0n,abs=negative?-this.coefficient:this.coefficient;
  const rounded=abs/divisor+(abs%divisor*2n>=divisor?1n:0n);
  return new Decimal(negative?-rounded:rounded,places);
 }
 number(){return Number(`${this.coefficient}e-${this.scale}`);}
}
export const decimal=(value:number)=>new Decimal(value);
