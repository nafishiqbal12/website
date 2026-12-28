// How we set each price. Checked on 29 December 2026. Not part of the website bundle.
// The price is the middle of two numbers, rounded to $50 or $100:
//   1. the average of published prices for the same small job (the middle of a range counts as its price)
//   2. our hours x $28, the middle of the $21 to $35 an hour that Upwork shows for DevOps engineers in Bangladesh
export const LOCAL_RATE = 28;

export const MARKET: Record<string, { hours: number; prices: Record<string, number> }> = {
  pipeline: { hours: 24, prices: { 'provencloud.io (standard)': 799, 'acquaintsoft.com $352-704': 528, 'anrotex.com': 1500 } },
  cloud: { hours: 48, prices: { 'acquaintsoft.com $1,408-2,640': 2024, 'anrotex.com': 3000 } },
  automation: { hours: 14, prices: { 'buldrr.com $400-1,200': 800, 'ryven.co $300-1,200': 750, 'judesktech.com starter': 249, 'agenticmarketingpro.com $300-2,000': 1150, 'affstudio.org $200-600': 400 } },
  'automation-system': { hours: 40, prices: { 'buldrr.com $1,500-4,500': 3000, 'ryven.co $1,500-5,000': 3250, 'agenticmarketingpro.com $1,500-5,000': 3250 } },
  'supervised-release': { hours: 10, prices: { '10 hours at the average hourly price of the monthly plans below': 717 } },
  'operating-setup': { hours: 12, prices: { 'anrotex.com AWS review': 500, 'provencloud.io AWS review (standard)': 1499 } },
  guide: { hours: 5, prices: { 'upwork.com $0.09 a word x 1,000': 90, 'tmco.io $150-500': 325, 'toolsforwriting.com $375-900': 638 } },
  'launch-kit': { hours: 16, prices: { 'swashenterprises.com technical': 699, 'swashenterprises.com blockchain': 749 } },
};

/** Dollars an hour in published plans of about 20 hours a month. */
export const MONTHLY_MARKET = { 'opsserving.com $800 / 20 h': 40, 'provencloud.io $1,500 / 20 h': 75, 'nxtgenitpark.com $2,000 / 20 h': 100 };
