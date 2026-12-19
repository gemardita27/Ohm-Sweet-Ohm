export const labels = {
  en: {
    language: 'Language', orderType: 'Dining option', dineIn: 'Dine in', takeout: 'Takeout',
    intro: 'Tap a dish to add it. Pay at the cashier after you order.',
    settings: 'Settings', sample: 'Sample mode – practice orders only', loading: 'Loading menu.',
    retry: 'Retry menu', api: 'Open menu API', noDishes: 'No dishes available.',
    categories: 'Menu categories', add: 'Add', view: 'View order', yourOrder: 'Your order',
    empty: 'Your order is empty. Tap a dish to start.', each: 'each', remove: 'Remove',
    total: 'Total', place: 'Place order', placing: 'Placing order…', clear: 'Clear order',
    back: 'Back to menu', placed: 'Order placed', samplePlaced: 'Sample order placed',
    number: 'Your order number is', watch: 'Watch the status screen. Your number appears under Payment first.',
    step1: 'Give your order number to the cashier.', step2: 'Pay so your order can go to the kitchen.',
    step3: 'Collect your food when your number shows under Ready.', start: 'Start a new order',
    returning: 'Returning to the menu in', seconds: 'seconds',
    payment: 'Preferred payment', cash: 'Cash', card: 'Card', wallet: 'E-wallet',
    paymentNote: 'Pay and confirm your method at the cashier.',
    discountNote: 'Present your Senior/PWD ID or promo at the cashier before paying.',
    settingsNote: 'Use the Kong proxy for live orders. Sample mode runs on this device.',
    sampleData: 'Use sample data (offline)', simulate: 'Simulate order submission failure', save: 'Save and reload menu', cancel: 'Cancel',
  },
  fil: {
    language: 'Wika', orderType: 'Paraan ng pagkain', dineIn: 'Dito kakain', takeout: 'Takeout',
    intro: 'Pumili ng pagkain para idagdag. Magbayad sa kahera pagkatapos umorder.',
    settings: 'Mga setting', sample: 'Sample mode – pang-ensayong order lamang', loading: 'Kinukuha ang menu.',
    retry: 'Subukang muli', api: 'Buksan ang menu API', noDishes: 'Walang available na pagkain.',
    categories: 'Mga kategorya', add: 'Idagdag', view: 'Tingnan ang order', yourOrder: 'Iyong order',
    empty: 'Wala pang order. Pumili ng pagkain para magsimula.', each: 'bawat isa', remove: 'Alisin',
    total: 'Kabuuan', place: 'I-order', placing: 'Ipinapadala ang order…', clear: 'Burahin ang order',
    back: 'Bumalik sa menu', placed: 'Na-order na', samplePlaced: 'Na-order na ang sample',
    number: 'Numero ng iyong order', watch: 'Tingnan ang status screen. Lalabas muna ang numero sa Payment.',
    step1: 'Ibigay ang order number sa kahera.', step2: 'Magbayad para maipadala sa kusina ang order.',
    step3: 'Kunin ang pagkain kapag nasa Ready na ang numero.', start: 'Bagong order',
    returning: 'Babalik sa menu sa loob ng', seconds: 'segundo',
    payment: 'Gustong paraan ng pagbabayad', cash: 'Cash', card: 'Card', wallet: 'E-wallet',
    paymentNote: 'Magbayad at kumpirmahin ang paraan sa kahera.',
    discountNote: 'Ipakita ang Senior/PWD ID o promo sa kahera bago magbayad.',
    settingsNote: 'Gamitin ang Kong proxy para sa live na order. Sa device lang ang sample mode.',
    sampleData: 'Gumamit ng sample data (offline)', simulate: 'Subukan ang order failure', save: 'I-save at i-reload ang menu', cancel: 'Kanselahin',
  },
}

export function getLabels(language) {
  return labels[language] || labels.en
}

export function categoryLabel(category, language) {
  if (language !== 'fil') return category
  return ({Drinks:'Mga inumin', Pizzas:'Mga pizza', Mains:'Pangunahing pagkain'})[category] || category
}
