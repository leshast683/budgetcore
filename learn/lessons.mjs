// Learn to Invest library: the single source of truth for every /learn/
// page. scripts/generate-learn.mjs turns this + learn/content/<slug>.html
// into static pages, and vite.config.js reads it to register each page as
// a build input. Adding a lesson = add an entry here + its content file.

export const SITE = 'https://www.budgetcore.net';

export const CATEGORIES = [
  { id: 'basics',   title: 'Basics',        blurb: 'Start here: how investing works and how to get ready.' },
  { id: 'strategy', title: 'Strategy',      blurb: 'Simple, proven ways to put money to work.' },
  { id: 'risk',     title: 'Risk & Costs',  blurb: 'What can go wrong, and the costs that quietly add up.' },
];

// `tip` is the matching title in the app's Learn to Invest carousel
// (investments.js INVESTING_TIPS) so carousel slides can deep-link here.
export const LESSONS = [
  { slug: 'investing-basics',         category: 'basics',   tip: 'Investing Basics',
    title: 'Investing Basics: What Actually Happens When You Invest $100',
    short: 'What actually happens when you invest $100?',
    related: ['how-compounding-works', 'index-funds-101', 'emergency-fund-first'],
    banner: '/learn-banners/investing-basics.jpg',
    icons: { 'where-your-100-goes': '/learn-banners/where-your-100-goes.png' } },
  { slug: 'how-compounding-works',    category: 'basics',   tip: 'How Compounding Works',
    title: 'How Compounding Works',
    short: 'Why small, consistent contributions add up faster than you think.',
    related: ['time-horizon', 'dollar-cost-averaging', 'expense-ratios'], calculator: true,
    banner: '/learn-banners/how-compounding-works-v2.jpg',
    icons: { 'why-time-is-the-biggest-lever': '/learn-banners/simple-vs-compound-v2.png' } },
  { slug: 'emergency-fund-first',     category: 'basics',   tip: 'Emergency Fund First',
    title: 'Build Your Emergency Fund First',
    short: 'Aim for 3–6 months of expenses in cash before investing.',
    related: ['investing-basics', 'time-horizon', 'risk-and-diversification'],
    banner: '/learn-banners/emergency-fund-first.jpg',
    icons: { 'how-much-to-save': '/learn-banners/how-much-to-save.png' } },
  { slug: 'time-horizon',             category: 'basics',   tip: 'Know Your Time Horizon',
    title: 'Know Your Time Horizon',
    short: "Money you'll need within 2–3 years usually doesn't belong in stocks.",
    related: ['risk-and-diversification', 'how-compounding-works', 'emergency-fund-first'], calculator: true,
    banner: '/learn-banners/time-horizon.jpg',
    icons: { 'why-time-changes-the-risk-picture': '/learn-banners/time-and-risk.png' } },
  { slug: 'index-funds-101',          category: 'strategy', tip: 'Index Funds 101',
    title: 'Index Funds 101',
    short: 'One low-cost fund can own hundreds of companies at once.',
    related: ['expense-ratios', 'risk-and-diversification', 'dollar-cost-averaging'],
    banner: '/learn-banners/index-funds-101.jpg',
    icons: { 'why-investors-like-them': '/learn-banners/why-investors-like-them.png' } },
  { slug: 'dollar-cost-averaging',    category: 'strategy', tip: 'Dollar-Cost Averaging',
    title: 'Dollar-Cost Averaging',
    short: 'Investing the same amount on a schedule smooths out price swings.',
    related: ['index-funds-101', 'how-compounding-works', 'time-horizon'], calculator: true,
    banner: '/learn-banners/dollar-cost-averaging.jpg',
    icons: { 'what-dollar-cost-averaging-means': '/learn-banners/what-dca-means.png' } },
  { slug: 'risk-and-diversification', category: 'risk',     tip: 'Risk & Diversification',
    title: 'Risk & Diversification',
    short: 'Why spreading your money across investments matters.',
    related: ['index-funds-101', 'time-horizon', 'investing-basics'],
    banner: '/learn-banners/risk-and-diversification.jpg',
    icons: { 'two-kinds-of-risk': '/learn-banners/two-kinds-of-risk.png' } },
  { slug: 'expense-ratios',           category: 'risk',     tip: 'Watch the Expense Ratio',
    title: 'Watch the Expense Ratio: How Small Fees Add Up',
    short: 'A 1% annual fee can quietly cost tens of thousands over decades.',
    related: ['index-funds-101', 'how-compounding-works', 'dollar-cost-averaging'], calculator: true,
    banner: '/learn-banners/expense-ratios.jpg' },
];

export const CALCULATOR = {
  slug: 'compound-interest-calculator',
  title: 'Compound Interest Calculator',
  short: 'See how a starting amount plus monthly contributions can grow.',
  description: 'Free compound interest calculator: see how your savings and monthly contributions could grow over time, with a year-by-year breakdown.',
  related: ['how-compounding-works', 'expense-ratios', 'time-horizon'],
};

// "Start here" learning path: the recommended reading order. Also drives
// the previous/next links on lesson pages.
export const PATH = [
  'investing-basics',
  'emergency-fund-first',
  'time-horizon',
  'how-compounding-works',
  'risk-and-diversification',
  'index-funds-101',
  'expense-ratios',
  'dollar-cost-averaging',
];
