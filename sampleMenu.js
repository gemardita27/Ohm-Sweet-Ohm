// Offline practice menu only; live prices and availability come from Kong/ERPNext.
const pizzas = [
  ['PZ01-PPRNI','Pepperoni Pizza',[120,160,200]],
  ['PZ02-MRGRT','Margherita Pizza',[120,160,200]],
  ['PZ03-HWANN','Hawaiian Pizza',[140,180,220]],
  ['PZ04-CMSPN','Creamy Spinach Pizza',[130,190,230]],
  ['PZ05-FRCHZ','4-Cheese Pizza',[130,190,230]],
  ['PZ06-ALLMT','All-Meat Pizza',[135,195,235]],
  ['PZ07-SPRMC','Supreme Combo Pizza',[160,220,280]],
]
const drinks = [
  ['CK','Coke'], ['CKZ','Coke Zero'], ['SP','Sprite'], ['RY','Royal'], ['IT','Iced Tea'],
]
const sizes = ['S','M','L','XL']
function variants(category, code, name, prices) {
  return prices.map((price,i)=>({category,item_code:`${code}-${sizes[i]}`,name:`${name}-${sizes[i]}`,price}))
}
export const samples = [
  ...pizzas.flatMap(([code,name,prices])=>variants('Pizzas',code,name,prices)),
  ...drinks.flatMap(([code,name])=>variants('Drinks',code,name,[40,55,70,85])),
]
