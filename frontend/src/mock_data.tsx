// Temporary mock data. Replace with backend API responses once wired up.

const TSLA = {
    keyMetrics: {
      EPV: { name: "EPV", value: 21875828054.424988, note: "NIL" },
      EV: { name: "EV", value: 1498166520000, note: "NIL" },
      ROIC: { name: "ROIC", value: 0.02952557971349814, note: "NIL" },
      OROIC: { name: "OROIC", value: 0.02952557971349814, note: "NIL" },
      "Margin of Safety": {
        name: "Margin of Safety",
        value: -0.9854,
        note: "NIL",
      },
    },
    overallMetrics: {
      "Current Market Cap": 1468486520000,
      ROIC: 0.02952557971349814,
      investedCapital: 77963000000,
      "Estimated Intangibles": 65423000000.0,
      "Average Interest Expense": 281200000.0,
      "Average EBIT": 9141800000.0,
      "Average Debt": 9238600000.0,
      "Prevailing Debt": 46193000000,
      "Adjusted Assets": 116053800000.0,
      "Total Liabilities": 54941000000,
      "Prevailing Equity": 82865000000,
      "Prevailing Cash": 16513000000,
      netPPE: 40643000000,
      netWorkingCapital: 36928000000,
      "Owners Earnings": 1552353562.0,
      "Maintenance Capex": 2184446438.0,
      "Estimated Reproduction Value": 181476800000.0,
      "Market Value": 1523427520000,
    },
    booleanMetrics: {
      "Sufficient Current Ratio": [true, 2.1644068865485275],
      "Reasonable Price to Earnings Ratio": [false, 382.2738534528203],
      "Conservatively Financed": [true, 0.060781098065396284],
      "No Losses": [true, null],
      "Consistent Growth": [false, 0.031200000000000002],
    },
    qualitativeMetrics: {
      "Company Name": "Tesla, Inc.",
      Description:
        "Tesla, Inc. designs, develops, manufactures, leases, and sells electric vehicles, and energy generation and storage systems in the United States, China, and internationally. It operates in two segments, Automotive, and Energy Generation and Storage. The Automotive segment offers electric vehicles, as well as sells automotive regulatory credits; and non-warranty after-sales vehicle, used vehicles, retail merchandise, and vehicle insurance services. This segment also provides sedans and sport utility vehicles through direct and used vehicle sales, a network of Tesla Superchargers, and in-app upgrades; purchase financing and leasing services; services for electric vehicles through its company-owned service locations and Tesla mobile service technicians; and vehicle limited warranties and extended service plans. The Energy Generation and Storage segment engages in the design, manufacture, installation, sale, and leasing of solar energy generation and energy storage products, and related services to residential, commercial, and industrial customers and utilities through its website, stores, and galleries, as well as through a network of channel partners; and provision of service and repairs to its energy product customers, including under warranty, as well as various financing options to its solar customers. The company was formerly known as Tesla Motors, Inc. and changed its name to Tesla, Inc. in February 2017. Tesla, Inc. was incorporated in 2003 and is headquartered in Austin, Texas.",
      Sector: "Consumer Cyclical",
    },
  };

// Shallow-merge overrides onto the TSLA baseline to fake other tickers for now.
const make = (
  qualitativeMetrics: any,
  keyMetrics: any = {},
  overallMetrics: any = {},
  booleanMetrics: any = {}
) => ({
  keyMetrics: { ...TSLA.keyMetrics, ...keyMetrics },
  overallMetrics: { ...TSLA.overallMetrics, ...overallMetrics },
  booleanMetrics: { ...TSLA.booleanMetrics, ...booleanMetrics },
  qualitativeMetrics,
});

export const STOCKS: Record<string, any> = {
  TSLA,
  AAPL: make(
    {
      "Company Name": "Apple Inc.",
      Description:
        "Apple Inc. designs, manufactures, and markets smartphones, personal computers, tablets, wearables, and accessories worldwide, and offers payment, cloud, and digital content services.",
      Sector: "Technology",
    },
    {
      EPV: { name: "EPV", value: 2750000000000, note: "NIL" },
      EV: { name: "EV", value: 3100000000000, note: "NIL" },
      ROIC: { name: "ROIC", value: 0.561, note: "NIL" },
      OROIC: { name: "OROIC", value: 0.48, note: "NIL" },
      "Margin of Safety": { name: "Margin of Safety", value: -0.11, note: "NIL" },
    },
    { "Current Market Cap": 3050000000000, ROIC: 0.561, "Owners Earnings": 99000000000, "Market Value": 3270000000000 },
    { "Reasonable Price to Earnings Ratio": [false, 31.2], "Consistent Growth": [true, 0.08] }
  ),
  NVDA: make(
    {
      "Company Name": "NVIDIA Corporation",
      Description:
        "NVIDIA Corporation provides graphics and accelerated computing platforms, powering gaming, professional visualization, data center, and automotive markets worldwide.",
      Sector: "Technology",
    },
    {
      EPV: { name: "EPV", value: 1900000000000, note: "NIL" },
      EV: { name: "EV", value: 3200000000000, note: "NIL" },
      ROIC: { name: "ROIC", value: 0.82, note: "NIL" },
      OROIC: { name: "OROIC", value: 0.71, note: "NIL" },
      "Margin of Safety": { name: "Margin of Safety", value: -0.41, note: "NIL" },
    },
    { "Current Market Cap": 3180000000000, ROIC: 0.82, "Owners Earnings": 56000000000, "Market Value": 3260000000000 },
    { "Reasonable Price to Earnings Ratio": [false, 58.4], "Consistent Growth": [true, 0.62] }
  ),
  MSFT: make(
    {
      "Company Name": "Microsoft Corporation",
      Description:
        "Microsoft Corporation develops and supports software, services, devices, and solutions worldwide across its Productivity, Intelligent Cloud, and More Personal Computing segments.",
      Sector: "Technology",
    },
    {
      EPV: { name: "EPV", value: 2600000000000, note: "NIL" },
      EV: { name: "EV", value: 3000000000000, note: "NIL" },
      ROIC: { name: "ROIC", value: 0.293, note: "NIL" },
      OROIC: { name: "OROIC", value: 0.25, note: "NIL" },
      "Margin of Safety": { name: "Margin of Safety", value: -0.13, note: "NIL" },
    },
    { "Current Market Cap": 2980000000000, ROIC: 0.293, "Owners Earnings": 83000000000, "Market Value": 3120000000000 },
    { "Reasonable Price to Earnings Ratio": [false, 34.1], "Consistent Growth": [true, 0.14] }
  ),
};

export const mockNews = [
    {
      category: "company",
      datetime: 1780976510,
      headline: "Why Is Tesla (TSLA) Stock Rocketing Higher Today",
      id: 140577241,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Shares of electric vehicle pioneer Tesla (NASDAQ:TSLA) jumped 5.5% in the afternoon session after the company's unsupervised robotaxi service launched in Austin over the weekend, the most concrete step yet toward the autonomous revenue story the stock has been pricing in, while JPMorgan's upgrade continued to provide institutional support in a broader risk-on session.",
      url: "https://finnhub.io/api/news?id=56b04c633e43182ad99c0ac760a01f4cb1879a15da00a2e60bd34fdda73bfc28",
    },
    {
      category: "company",
      datetime: 1780971300,
      headline: "ValuEngine Weekly Market Summary And Commentary",
      id: 140577886,
      image:
        "https://static.seekingalpha.com/cdn/s3/uploads/getty_images/2249691593/image_2249691593.jpg?io=getty-c-w1536",
      related: "TSLA",
      source: "SeekingAlpha",
      summary:
        "U.S. equity markets moved lower this week, with weakness concentrated in growth and technology-linked areas.",
      url: "https://finnhub.io/api/news?id=03f78bab5f92598d5453366454323c7f01cd24f091cb881c9fc0e76b03ed04dc",
    },
    {
      category: "company",
      datetime: 1780964288,
      headline:
        "ASML Weighs Musk Terafab Talks Against Valuation And Governance Questions",
      id: 140576502,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Elon Musk joined ASML Holding’s (ENXTAM:ASML) recent technology conference virtually to discuss chip manufacturing ambitions tied to the proposed Terafab project. Musk and ASML executives held direct talks about supplying advanced lithography equipment for a planned Terafab chip fabrication facility supporting Tesla, SpaceX and xAI. The invitation triggered internal pushback from some ASML employees, who raised concerns about Musk’s involvement and its implications for the company’s values...",
      url: "https://finnhub.io/api/news?id=c6d12fd63367a04d6dd66af858bde1e65ee27d7681f7cc4a2efd59b981a303f8",
    },
    {
      category: "company",
      datetime: 1780963964,
      headline:
        "TSLA Stock: Cathie Wood Slaps $75 Robotaxi Ticket Into ARK’s Bull Case",
      id: 140576503,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Cathie Wood experienced an unsupervised Tesla Robotaxi ride in Austin on Monday and immediately added a new cost line item to ARK Invest’s valuation model after the vehicle received a $75 parking ticket.",
      url: "https://finnhub.io/api/news?id=5519aa6cd24a3d738106707437f849e92235873a71457dccfc69cf5271023215",
    },
    {
      category: "company",
      datetime: 1780953416,
      headline:
        "Dow Jones Futures: Trump, Iran Comments Spark Tech Rebound; Apple, Micron, Nvidia, Sandisk, Tesla Are Big Movers",
      id: 140574127,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Dow Jones Futures: President Trump and Iran's comments sparked a tech rebound Monday. Micron, Nvidia and Sandisk were big winners.",
      url: "https://finnhub.io/api/news?id=6c3fe0429fb798eee0f4de5fea5d92ccf0516eff705497606522a269999846e3",
    },
    {
      category: "company",
      datetime: 1780947723,
      headline:
        "SPACEX Heads To Nasdaq — But Steve Eisman Is ‘Not A Fan’ Of The IPO Or Potential Tesla Merger",
      id: 140572447,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Eisman on Monday expressed skepticism about SpaceX potentially merging with EV Giant Tesla Inc (TSLA), highlighting the latter company’s many challenges.",
      url: "https://finnhub.io/api/news?id=72fc08e9368de0eaf0d3db87f9ffbdf8f2109abccf590e179950d4bdc6a92ead",
    },
    {
      category: "company",
      datetime: 1780947665,
      headline:
        "JPMorgan Just Dramatically Reversed Course on Tesla Because TSLA Stock Has Massive Physical AI Potential",
      id: 140576504,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "A long-time Tesla bear just changed its tune, and the reason has almost nothing to do with cars.",
      url: "https://finnhub.io/api/news?id=83f6d3ba6477d44e47ea876f2a7a3ece123180fe6facef677e64d21563a6cae8",
    },
    {
      category: "company",
      datetime: 1780938420,
      headline:
        "Micron, Intel, Tesla, Apple, Lilly, and More Stocks That Explain Today’s Market",
      id: 140570692,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "The brutal AI selloff that rocked the market on Friday may end up being short-lived, judging by how chip makers are trading Monday.",
      url: "https://finnhub.io/api/news?id=4d110ee2d8af81749f088eca00f7a4dc8fbb9e50b1035fd6bf6efd2a2131d0c1",
    },
    {
      category: "company",
      datetime: 1780941900,
      headline:
        "Curious about the most active S&P500 stocks in today's session?",
      id: 140571396,
      image:
        "https://www.chartmill.com/images/uploads/CM_Most_Active_Stocks_Small_free_fec0650b7f.webp",
      related: "TSLA",
      source: "ChartMill",
      summary:
        "Looking for the most active S&P500 stocks in today's session? Join us as we dive into the US markets on Monday and discover the stocks that are dominating the trading activity and setting the pace for the market.",
      url: "https://finnhub.io/api/news?id=a965db2c66c4eb3b53ff40817e32ba34b46c6c17628acb63ecf03b12fa49605c",
    },
    {
      category: "company",
      datetime: 1780941778,
      headline:
        "Bolt, Stellantis, Pony.ai to launch autonomous vehicle test program in Luxembourg",
      id: 140572520,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Estonian vehicle sharing platform Bolt will launch its first \u200cautonomous mobility test program in \u200cLuxembourg in collaboration with carmaker Stellantis and Chinese \u200brobotaxi operator Pony.ai, the companies said on Monday. The announcement followed a joint declaration of intent signed by 18 \u200cEuropean Union member \u2060states on large-scale cross-border tests for autonomous vehicles under the \u2060European Automotive Action Plan. Their pilot program will focus on validating the safety, \u200bperformance and \u200bregulatory readiness \u200bof Pony.ai's autonomous vehicles \u200cin Luxembourg's traffic environment, the companies said.",
      url: "https://finnhub.io/api/news?id=9fb6db9abae0ffb5671a818b0408702866eea11ffd4548c452cfc887c49b620f",
    },
    {
      category: "company",
      datetime: 1780941000,
      headline:
        "Baron Funds Got Boost From Updated Value of Their SpaceX Stock",
      id: 140572521,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "The $17 billion Baron Partners fund and the $3.7 billion Baron Asset both got big gains last Thursday—almost 7% and 8%, respectively.",
      url: "https://finnhub.io/api/news?id=1d812b59908d555e37482da2cdb060819dd0d1cc4303ece3e26e04eb9cbd62b6",
    },
    {
      category: "company",
      datetime: 1780940220,
      headline:
        "Will SpaceX Merge With Tesla? The Answer Might Be Hiding in Plain Sight.",
      id: 140570657,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "SpaceX just filed an amendment to its IPO documentation, and one sentence suggests a major deal could be on the horizon.",
      url: "https://finnhub.io/api/news?id=3145b41a095c79ff1dae3ef6a6fc1149035b311f61e04eb9dc08b887f2cc1582",
    },
    {
      category: "company",
      datetime: 1780936730,
      headline:
        "Elon Musk: Coding Was a Top Job for Decades. It Will Be Dead By the End of the Year.",
      id: 140570697,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Tesla (NASDAQ:TSLA) CEO Elon Musk has made yet another sweeping prediction about the future of work, this time aimed squarely at software engineers. Speaking at a recent conference, the Tesla chief argued that the entire practice of writing code in human-readable programming languages is about to become obsolete. In a clip circulated on X by @Bitcoin_Teddy, ... Elon Musk: Coding Was a Top Job for Decades. It Will Be Dead By the End of the Year.",
      url: "https://finnhub.io/api/news?id=1794272699f29fbc8c8aaefdc1d2ab19be08cc22f9e1fc28394818fee69c0b61",
    },
    {
      category: "company",
      datetime: 1780936500,
      headline:
        "At a $1.2 Trillion Market Cap, Is Tesla Stock Overvalued or Undervalued Right Now?",
      id: 140570758,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Tesla shares have historically been an unstoppable force, but it's now time for investors to assess the company's valuation.",
      url: "https://finnhub.io/api/news?id=57def99296d2e81c6527b4312bf2fefe056de1232ba3845c99218cc2b0984988",
    },
    {
      category: "company",
      datetime: 1780935764,
      headline:
        "With SpaceX IPO Imminent, This Strategy In Options Trading Bets On Rotation Out Of Tesla Stock",
      id: 140570759,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "The largest IPO in history is days away, with SpaceX set to begin trading this Friday.  While attention is fixed on the debut, investors may be overlooking a more actionable trade in Elon Musk's other public company, Tesla.  Tesla's fundamentals have defied conventional logic since the company's inception.",
      url: "https://finnhub.io/api/news?id=38c6804a9fa0ec5bcbbc85a6ccb96304791cd79685af79e3852ab76010e961e1",
    },
    {
      category: "company",
      datetime: 1780934414,
      headline:
        "If AI Is Coming For Jobs, Is Universal Basic Income the Answer?",
      id: 140570760,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "UBI is gaining attention as a potential response to AI-driven job loss. Guaranteed income pilot programs are showing benefits—yet critics question their cost and long-term effects.",
      url: "https://finnhub.io/api/news?id=efcd5fba264f234552253d6670c0d265a4fe2acf1b827de9bf4751864c069da3",
    },
    {
      category: "company",
      datetime: 1780933846,
      headline: "Is the SpaceX IPO Crashing the Crypto Market?",
      id: 140570761,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "The crypto market faces a hard question this morning. Can a single initial public offering, even one of historic scale, pull enough capital out of digital assets to bend their price action? Bitcoin (CRYPTO:BTC) is trading near $63,800, up 2.8% over the past 24 hours, yet the multi-week chart tells a different story. Despite today’s ... Is the SpaceX IPO Crashing the Crypto Market?",
      url: "https://finnhub.io/api/news?id=e069f69f414afff2f33ae74eeb9eaeaae5a1c996b1eae96c9a8e9361fa363b24",
    },
    {
      category: "company",
      datetime: 1780933653,
      headline:
        "Buy The Dip? Not So Fast. 6 Stocks Investors Ignored In Last Week's Chaos",
      id: 140575306,
      image:
        "https://cdn.benzinga.com/files/images/story/2026/06/08/retail-traders---EK.jpeg?width=2048&height=1536",
      related: "TSLA",
      source: "Benzinga",
      summary:
        "The biggest names weren&#39;t bought as much as expected when tech stocks bombed last Friday.",
      url: "https://finnhub.io/api/news?id=e2eec2d13edbc3c62b92db508815ce3ce4674461ff4b706ed938c8078c46cc4d",
    },
    {
      category: "company",
      datetime: 1780931390,
      headline: "1 Nasdaq 100 Stock to Target This Week and 2 That Underwhelm",
      id: 140568921,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "While the Nasdaq 100 (^NDX) is filled with cutting-edge technology and consumer companies, not all are on solid footing. Some are dealing with declining demand, high costs, or regulatory pressures that could limit future upside.",
      url: "https://finnhub.io/api/news?id=7ed562bef31d86765d991b033d062fb3ff0f9e81d7a47a2bf9353669040eb652",
    },
    {
      category: "company",
      datetime: 1780930756,
      headline:
        "Intel Stock Jumps As Google Reportedly Signs On As Foundry Customer",
      id: 140568873,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Intel stock jumped on a news report that Alphabet unit Google has signed on as a customer for Intel's chip foundry.",
      url: "https://finnhub.io/api/news?id=ff861512a1b2494b490e054a950ede9cfd2a8d6b19418caf059419593a3ec9fd",
    },
    {
      category: "company",
      datetime: 1780930551,
      headline:
        "AutoCanada Expands Collision Platform With Acquisition of Contemporary Coachworks in Calgary",
      id: 140568923,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "AutoCanada (ACQ.TO) announced Monday the completion of its acquisition of Contemporary Coachworks.",
      url: "https://finnhub.io/api/news?id=1ed7f3cf1f63750955ac38d484b6e50f5d7d01efbbd850afede2144815c1cec5",
    },
    {
      category: "company",
      datetime: 1780927480,
      headline: "Tesla: 190x P/E Ratio Reexamined",
      id: 140571226,
      image:
        "https://static.seekingalpha.com/cdn/s3/uploads/getty_images/2177412780/image_2177412780.jpg?io=getty-c-w1536",
      related: "TSLA",
      source: "SeekingAlpha",
      summary:
        "Tesla, Inc. is a Strong Buy on EV growth, FSD and robotaxi catalysts, and undervalued owner earnings. Click for this TSLA stock update.",
      url: "https://finnhub.io/api/news?id=e330929c2af099851f508a93a3f8b41319c6d1367d2417adaa1c22dfb5a08b58",
    },
    {
      category: "company",
      datetime: 1780927020,
      headline: "I Used Starlink—and It’s Absolutely Incredible",
      id: 140568924,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "What SpaceX’s Starlink is worth is for each investor to decide. How it works is easier to say. It’s remarkable.",
      url: "https://finnhub.io/api/news?id=a008ff1182dadd6011f572a9e6499542708ec736d30e4e4282c50bb23deebdf7",
    },
    {
      category: "company",
      datetime: 1780926041,
      headline:
        "Panasonic repurposes Kansas plant for AI data center batteries",
      id: 140567729,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "The Japanese conglomerate plans to begin U.S. data center battery production by fiscal 2028, with a sales target of at least 950 billion yen",
      url: "https://finnhub.io/api/news?id=d72dbbdcbf1c88936909bd3777b06f9ab806379cc38cf742fb2fa75d350f8858",
    },
    {
      category: "company",
      datetime: 1780925643,
      headline: "Tesla China Retail Sales Jump 22%. The Stock Is Bouncing.",
      id: 140567730,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Tesla retail sales in China grew 22% year-over-year in May, ending a two-month decline. Tesla stock rose modestly early Monday after diving last week.",
      url: "https://finnhub.io/api/news?id=1b0fa5d2d69f70873d04cf29c6c061fb9c6497fe834bc43a256dd6d7b742fa71",
    },
    {
      category: "company",
      datetime: 1780924609,
      headline: "SpaceX IPO: Should You Buy SPCX Stock?",
      id: 140568925,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "The massive SpaceX IPO is almost here, with Elon Musk's space exploration and satellite company expected to start trading this Friday.",
      url: "https://finnhub.io/api/news?id=9d44d408272b9ca496934f540c6999db920c7be90584879e61798ef1ce59113c",
    },
    {
      category: "company",
      datetime: 1780924354,
      headline:
        "Alphabet taps Intel to make three million in-house chips, The Information reports",
      id: 140567646,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Alphabet's Google has placed an order with Intel to manufacture \u200cmore than three million tensor processing \u200cunits in 2028, The Information reported on Monday, citing \u200bpeople with direct knowledge of the discussions.  Nvidia has not placed an order with Intel yet, but has been evaluating whether the \u200ccompany's technology can \u2060be used to make a processor that combines four graphics chips \u2060into a single unit, the report said.  Intel's shares surged more than 13% in premarket \u200btrading.",
      url: "https://finnhub.io/api/news?id=8a75a223068b1c23abdfb7d99f1e5c353be6541b26b9faab99bbe652bb3b5e52",
    },
    {
      category: "company",
      datetime: 1780922400,
      headline: "Tesla Stock Rises Ahead of SpaceX’s Friday IPO",
      id: 140567698,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Shares of the electric-vehicle maker were up 1.4% at $396.65 in premarket trading, while  futures were up 0.4% and  futures were down 0.1%.  Investors are waiting to see if some investors will sell Tesla stock to buy SpaceX shares.  Technical factors like that can create short-term price distortions.",
      url: "https://finnhub.io/api/news?id=d12642364b1368e5a439c7aded6799ba9b1686acd08b285b2b1ca6ed4f7cad81",
    },
    {
      category: "company",
      datetime: 1780922202,
      headline:
        "Big Short Legend Calls SpaceX Valuation 'Crazy,' Warns AI Push Has Made The Story 'Far Riskier'",
      id: 140569919,
      image:
        "https://cdn.benzinga.com/files/images/story/2026/06/08/Cali--Colombia---May-6-2022-spacex-Logo-.jpeg?width=2048&height=1536",
      related: "TSLA",
      source: "Benzinga",
      summary:
        "&#34;Big Short&#34; legend Steve Eisman calls the SpaceX IPO valuation &#34;crazy,&#34; warning that its expensive pivot to AI has made it a risky, FOMO-driven cult stock.",
      url: "https://finnhub.io/api/news?id=dcab8006fdb0a823fadc50fed3ce10d773683be9e64862d1a3b0450a6c8d8f82",
    },
    {
      category: "company",
      datetime: 1780920000,
      headline:
        "SpaceX is being 'rushed' into the public market, strategist says",
      id: 140567734,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Humilis Investment Strategies chief investment officer and CEO Brian Belski chats with Yahoo Finance's Julie Hyman about why he won't be buying SpaceX (SPAX.PVT) when it goes public.",
      url: "https://finnhub.io/api/news?id=4937ef1ca01c5b77bf6fb617ca806f438f94c35557b890ff94f04040d05a57f7",
    },
    {
      category: "company",
      datetime: 1780917406,
      headline:
        "Apple Is 'Famously Late To New Markets': Why Gene Munster Says 2026 Is 'The Most Important WWDC' In 43 Years",
      id: 140569380,
      image:
        "https://cdn.benzinga.com/files/images/story/2026/06/08/Apple-Expands-Rapidly-In-India.jpeg?width=2048&height=1536",
      related: "TSLA",
      source: "Benzinga",
      summary:
        "Apple hosts the 2026 WWDC event this week. Tech investor Gene Munster has high hopes for the event and company going forward.",
      url: "https://finnhub.io/api/news?id=10a968564e9faae5b49d0341e488a2110205c9145808084d93664b4fc49cbcd9",
    },
    {
      category: "company",
      datetime: 1780916450,
      headline:
        "The 3x Leverage That Built a 192% Year Just Took Back 18% in Hours",
      id: 140566846,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "On Friday, June 5, 2026, the MicroSectors FANG Innovation 3x Leveraged ETN (NYSEARCA:BULZ) closed at $41.05, down roughly 18% from the prior close of $49.89. If you held $10,000 of BULZ at Thursday’s close, you woke up Saturday with roughly $8,228 and a question about what just happened. The honest answer is that nothing exotic ... The 3x Leverage That Built a 192% Year Just Took Back 18% in Hours",
      url: "https://finnhub.io/api/news?id=750e4c8955ef24ff93ab28ed1f98beda58368f538a1ad9887f9ebe3807d07678",
    },
    {
      category: "company",
      datetime: 1780915204,
      headline:
        "Latest News In Electric Vehicles - Innovative Tool Enhances Design Efficiency for Onsemi Solutions",
      id: 140566902,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "onsemi has unveiled its Elite Pairing Studio, an innovative online design tool aimed at optimizing power electronics applications, including those used in electric vehicles. This first-of-its-kind platform facilitates the pairing of silicon carbide (SiC) MOSFETs and gate drivers, offering engineers enhanced visibility into device-level behavior to make more informed design decisions early in the development process. The Studio aims to reduce design iterations and risks by enabling efficient...",
      url: "https://finnhub.io/api/news?id=2381f970eba5b550abd0efce77e69d2f7f71e66def0144a38f5d89ba3e808806",
    },
    {
      category: "company",
      datetime: 1780914878,
      headline:
        "Stock Market Today: Futures Mostly Higher After Indexes Plunge to End Last Week; Oil Prices Jump on Israel-Iran Fighting",
      id: 140566903,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Stock futures were mostly higher to begin a new week of trading after major indexes tumbled Friday, even though oil prices surged on renewed fighting between Iran and Israel.",
      url: "https://finnhub.io/api/news?id=c058ae7bd667c2507fbc0db76a3014df5c4bcae4293b6b18a2e48116acb917f5",
    },
    {
      category: "company",
      datetime: 1780911087,
      headline:
        "SpaceX Feels Expensive At $1.8 Trillion? 85% Of Hyperliquid Traders Are Still Long",
      id: 140568507,
      image:
        "https://cdn.benzinga.com/files/images/story/2026/06/08/October-31-2025--Texas-Usa--Logo-Spacex-.jpeg?width=2048&height=1536",
      related: "TSLA",
      source: "Benzinga",
      summary:
        "SpaceX will launch at a $1.8 trillion valuation on Nasdaq on Thursday, yet traders on Hyperliquid are pricing the company as high as $2.15 trillion in pre-IPO perpetual contracts.",
      url: "https://finnhub.io/api/news?id=90bbf6d7bd5256cd2e65064b6b813a52ebe64d955a945ebf2e102fca42298e4f",
    },
    {
      category: "company",
      datetime: 1780910946,
      headline:
        "College Professors Say Gen Z's Reading Skills Are Slipping As Students Turn To AI Summaries And Screens",
      id: 140569922,
      image:
        "https://cdn.benzinga.com/files/images/story/2026/06/08/Two-Excited-Roommates-Reading-Good-News-.jpeg?width=2048&height=1536",
      related: "TSLA",
      source: "Benzinga",
      summary:
        "Professors warn Gen Z students are struggling with reading as literacy scores and book reading decline.",
      url: "https://finnhub.io/api/news?id=eaeada3326a9f5d991bf4509f659c797505fc1bb02977e24e267b79d95885bef",
    },
    {
      category: "company",
      datetime: 1780909200,
      headline: "How Tesla’s Semi could reshape transform freight transport",
      id: 140566232,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Tesla is betting its Semi can transform freight transport with lower costs, longer range, and cleaner energy as diesel prices rise",
      url: "https://finnhub.io/api/news?id=4efd78eaad9f9c49f0cd8547981d6e8e81af0e77166aaea2c41fb10a2752c7f5",
    },
    {
      category: "company",
      datetime: 1780905684,
      headline:
        "Panasonic to start US data centre battery production by fiscal 2028",
      id: 140566233,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        'Panasonic Holdings said on Monday it plans to \u200cstart mass production of battery \u200ccells for data centre applications at a plant \u200bin the U.S. state of Kansas in the financial year 2028, which ends March 2029.  • Panasonic Energy also plans to build a third plant in Mexico with mass production scheduled for the fiscal year 2028.  • Panasonic \u200cEnergy CEO Kazuo Tadanobu \u200bsaid the unit\'s 950 \u200bbillion yen \u200bsales target for data centre-related \u200cenergy storage systems in \u200bthe 2028 \u200bfinancial year was a "minimum commitment", adding that the business would aim to \u200blift sales \u200cto more than 1 trillion yen.',
      url: "https://finnhub.io/api/news?id=efef3aa2f0a1e66f4b94063e193ed4618cde4dcd74fb2c58053035166ddafd8b",
    },
    {
      category: "company",
      datetime: 1780904520,
      headline:
        "Should You Buy SpaceX Stock This Week? Bull, Bear Arguments, and Red Herrings.",
      id: 140566224,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Depending on who investors read, the SpaceX IPO will either end Western civilization while ruining working-class retirement funds or usher in an AI-enabled global utopia, generating trillions in profits.  For bullish investors, including Baron Capital and ARK Invest, the projected $1.8 trillion valuation for SpaceX feels like a bargain for three main reasons.",
      url: "https://finnhub.io/api/news?id=9be0794a28a8dbba5ff430c3c2937595fd9b4972469a053a262d50932a8d7a80",
    },
    {
      category: "company",
      datetime: 1780900428,
      headline:
        "Elon Musk's Tesla Reports 22% China Sales Growth, 68% Export Surge In May",
      id: 140569923,
      image:
        "https://cdn.benzinga.com/files/images/story/2026/06/08/Focused-Shot-Capturing-Elon-Musk-Alongsi.jpeg?width=2048&height=1536",
      related: "TSLA",
      source: "Benzinga",
      summary:
        "Tesla saw growth in Chinese sales and exports in May, according to the Chinese Passenger Car Association Data as sales grew 22.6% in May.",
      url: "https://finnhub.io/api/news?id=6aca227b42238e2a772b5648035f68eeca8455c9a4a4b396878576d80fd1794a",
    },
    {
      category: "company",
      datetime: 1780899651,
      headline:
        "'Driverless Trucks Are Here—and They're Delivering Bags of Doritos' - WSJ Exclusive",
      id: 140569411,
      image: "",
      related: "TSLA",
      source: "Benzinga",
      summary:
        "https://www.wsj.com/business/logistics/driverless-trucks-are-hereand-theyre-delivering-bags-of-doritos-ee4495f0",
      url: "https://finnhub.io/api/news?id=871fd3be3cdc668e1aae126c5e6b07a9fee31dee47855efd04f1e7d9bc0dd83d",
    },
    {
      category: "company",
      datetime: 1780897860,
      headline:
        "Will SpaceX Merge With Tesla? Here's What Prediction Markets Say.",
      id: 140564992,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Trends on Kalshi and Polymarket are increasingly showing people betting that Elon Musk will push to combine his two largest companies.",
      url: "https://finnhub.io/api/news?id=fad5163ff2b0325ae8621afe34a29797640f6ff425ceb2d7a0b83df058c2d1ba",
    },
    {
      category: "company",
      datetime: 1780887007,
      headline:
        "Elon Musk Reacts To $30 Trillion SpaceX Valuation Call: 'Ron Is Smart'",
      id: 140569925,
      image:
        "https://cdn.benzinga.com/files/images/story/2026/06/08/A-Stock-Portrait-Photograph-Of-Elon-Musk.jpeg?width=2048&height=1536",
      related: "TSLA",
      source: "Benzinga",
      summary:
        "Elon Musk praises investor Ron Baron for predicting SpaceX could become most valuable company ever ahead of IPO.",
      url: "https://finnhub.io/api/news?id=5be6eb6e2eadf2d600cc2955b24b27342fa9d181e13a9b19d9e1c039f43b4ba6",
    },
    {
      category: "company",
      datetime: 1780884377,
      headline: "CNBC Daily Open: The great tech retreat",
      id: 140570113,
      image:
        "https://image.cnbcfm.com/api/v1/image/108229416-1763667538805-gettyimages-2247070062-NASDAQ_CRYPTO.jpeg?v=1774563267&w=1920&h=1080",
      related: "TSLA",
      source: "CNBC",
      summary:
        "Silicon Valley's sell-off gathers speed in Asia, with chip-heavy indices bearing the brunt of the declines, while tensions in Iran send oil prices higher.",
      url: "https://finnhub.io/api/news?id=97d59e3b49abe10434f1b31ca424116f7b9015b6c74bf4e77b2635ea23dd0915",
    },
    {
      category: "company",
      datetime: 1780878000,
      headline:
        "Prediction: SpaceX Won't Merge With Tesla. It's Going to Buy This Nvidia-Backed Artificial Intelligence (AI) Company Instead.",
      id: 140563841,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Some investors think SpaceX could be interested in combining with Tesla following its $75 billion IPO.",
      url: "https://finnhub.io/api/news?id=ea23c1fd91ce76f21e6b82e6751f471a946c4b8aaa64e68e0a0fa8ce6b324fde",
    },
    {
      category: "company",
      datetime: 1780875510,
      headline:
        "Is Tesla, Inc.\xa0(TSLA) among the Top 10 Stocks That Members of Congress Own?",
      id: 140563014,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "With 123 hedge fund holders as of Q1 2026, Tesla, Inc. (NASDAQ:TSLA) is among the Top 10 Stocks That Members of Congress Own. Tesla, Inc. (NASDAQ:TSLA) received a notable vote of confidence from analysts on June 5 when Erste Group upgraded the stock to Hold from Sell. While the firm acknowledged that Tesla’s valuation remains elevated, it […]",
      url: "https://finnhub.io/api/news?id=7729d17acffd56c892a64fd633004c5d2ad20c94cc4bb690fb7ebe6e402649a0",
    },
    {
      category: "company",
      datetime: 1780870244,
      headline:
        "Tesla Bitcoin Hit Versus China Growth Puts Focus On Core Value",
      id: 140563015,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Tesla (NasdaqGS:TSLA) has seen a sharp decline in the value of its Bitcoin holdings following the recent cryptocurrency downturn. The company’s digital asset exposure is back in focus as investors reassess the risk profile of its crypto strategy. At the same time, Tesla reported around 40% sales growth in China for May, highlighting stronger activity in a key market. Tesla is also expanding the rollout of its Full Self-Driving (FSD) software in China, one of its most important international...",
      url: "https://finnhub.io/api/news?id=cbee4aec6166e36a1c5b2f81f2b164b2af6d17e31afdc9f716ba3d54c20c42fe",
    },
    {
      category: "company",
      datetime: 1780868327,
      headline:
        "China's Xi to visit North Korea for first time in seven years as Beijing tests its influence over Kim",
      id: 140570186,
      image:
        "https://image.cnbcfm.com/api/v1/image/108317851-1780837686174-gettyimages-2233090448-CHINA-BEIJING-XI_JINPING-KIM_JONG_UN-TALKS_CN.jpeg?v=1780837869&w=1920&h=1080",
      related: "TSLA",
      source: "CNBC",
      summary:
        'North Korea may use the summit as an opportunity to press for economic concessions or Beijing\'s "tacit recognition" of its nuclear status, analysts say.',
      url: "https://finnhub.io/api/news?id=f949724cfd7dd0750bcec95e9838f06417dd5f76900848a4cff854798ce204d4",
    },
    {
      category: "company",
      datetime: 1780862515,
      headline:
        "Elon Musk In Direct Talks With ASML For $119B TeraFab Chip Plant: CEO Calls Him 'Very Serious'",
      id: 140562383,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Elon Musk's proposed TeraFab chip manufacturing facility in Texas, intended to support AI infrastructure expansion, is already drawing attention from chip-equipment supplier ASML (NASDAQ:ASML), according to Reuters. ASML CEO Christophe Fouquet warned that Musk's semiconductor ambitions tied to Tesla Inc.(NASDAQ:TSLA),...",
      url: "https://finnhub.io/api/news?id=368b7baf123d649d18bf2b220cff5ed7b6d33ad82589c27f2ff4b3f2158101d1",
    },
    {
      category: "company",
      datetime: 1780859580,
      headline: "BYD just answered the question Tesla keeps fighting in court",
      id: 140561241,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Every new piece of car technology eventually runs into the same awkward question. When it works, the carmaker takes the credit. When it fails, who takes the blame? For self-driving software, the industry settled that question years ago, and it settled it in the carmaker's favor. The marketing ...",
      url: "https://finnhub.io/api/news?id=4c5dd08bbceb041ec4f1488549da580dd6b2c37c509a04695be25c564c29351a",
    },
    {
      category: "company",
      datetime: 1780858260,
      headline: "Starlink Is Incredible—and It’s the Key to the SpaceX IPO",
      id: 140561242,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "What SpaceX’s Starlink is worth is for each investor to decide. How it works is easier to say. It’s remarkable.",
      url: "https://finnhub.io/api/news?id=defd99cd68deedb8b19b83e5ca3686c05aa53b95cb072aa19942615f0487944f",
    },
    {
      category: "company",
      datetime: 1780837099,
      headline:
        "What Jensen Huang Just Said About Elon Musk Shows Why Tesla May Be Worth More Than SpaceX",
      id: 140559135,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Artificial intelligence has created some of the biggest winners in market history. Nvidia‘s (NASDAQ:NVDA) market value has surged into the trillions as companies race to build AI infrastructure, while investors have rewarded businesses tied to data centers, chips, and cloud computing. Yet the next phase of AI may not live inside servers. It may walk ... What Jensen Huang Just Said About Elon Musk Shows Why Tesla May Be Worth More Than SpaceX",
      url: "https://finnhub.io/api/news?id=25aac8f1b090b33f403a3637483f21230dc6bde3b46ccec558f2c5bdc382543f",
    },
    {
      category: "company",
      datetime: 1780834282,
      headline:
        "“Wait for the First Dip and Then Come In.” How Wall Street Experts Are Playing the SpaceX IPO.",
      id: 140559141,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "While much of the market is gearing up to chase the SpaceX listing on day one, Constellation Research Chairman Ray Wang appeared on CNBC’s Squawk Box this morning, June 5, with a different message for retail investors: “I would actually wait for the IPO and wait for the first dip and then come in,” Wang ... “Wait for the First Dip and Then Come In.” How Wall Street Experts Are Playing the SpaceX IPO.",
      url: "https://finnhub.io/api/news?id=5bdca86156291d876ed007305eb1e02f20ea53698ee280723e993402d126ec9d",
    },
    {
      category: "company",
      datetime: 1780833480,
      headline:
        "Patrick Bet-David Show’s Adam Sosnick Compares His Bitcoin 'Dry Powder' To The Tesla Cash That Built SpaceX",
      id: 140559169,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Bet-David said Bitcoin could go down to $30,000 or up to $130,000 on macro shifts, while Tom Ellsworth said Saylor's paper loss is meaningless until he sells.",
      url: "https://finnhub.io/api/news?id=cfb8e86209b66e28fa32d5daf9b3d4ef7e89e7d68da73afb4015afad0173ffcb",
    },
    {
      category: "company",
      datetime: 1780831500,
      headline: "Why Growth Investors Should Avoid the SpaceX IPO",
      id: 140558626,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "The long-term growth potential of the stock compares poorly to Elon Musk's other company, Tesla, for one key reason.",
      url: "https://finnhub.io/api/news?id=541c68174bd05ab27810696b18f3d2b6fe4d387673e106c892bbdea61f8902f6",
    },
    {
      category: "company",
      datetime: 1780821216,
      headline:
        "Consumer Tech News (June 1-3): AI Demand Surge Prompts Big Earnings Beat, AI Can Steal Jobs & More",
      id: 140569958,
      image:
        "https://cdn.benzinga.com/files/images/story/2026/06/07/Ai-And-Finance-Concept--Artificial-Intel.jpeg?width=2048&height=1536",
      related: "TSLA",
      source: "Benzinga",
      summary:
        "Broadcom, CrowdStrike, Samsara Beat Earnings on AI Demand Surge. Microsoft accelerates quantum computing ambitions, aiming to deliver a commercially viable scalable system by 2029.",
      url: "https://finnhub.io/api/news?id=ec05d9d4a6990ecd5ce0b606d4e04354c83872263ce92ceeacceb9d51de3153d",
    },
    {
      category: "company",
      datetime: 1780818682,
      headline: "Where do Waymo and Tesla currently stand in the AV race?",
      id: 140557792,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Investing.com -- Tesla (NASDAQ: TSLA) is making progress in autonomous driving, but Waymo remains the clear leader in commercial robotaxi operations, according to a Barclays research note.",
      url: "https://finnhub.io/api/news?id=5bf5784a333c1e1bfde0538ef9ae4ef52324ac5c2f63a71954f99760aa189899",
    },
    {
      category: "company",
      datetime: 1780803720,
      headline: 'The 4 Best "Magnificent Seven" Stocks to Buy Now',
      id: 140556872,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Amazon, Meta Platforms, Microsoft, and Nvidia look underpriced.",
      url: "https://finnhub.io/api/news?id=9c1c3792645d3e8a18d21cfa0678f05598790af346e7ff76c070925878f30c64",
    },
    {
      category: "company",
      datetime: 1780798800,
      headline:
        "Meet the AI Company That Can Thrive Even if an AI Bubble Bursts",
      id: 140556876,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Tesla is integrating artificial intelligence (AI) into its solutions rather than relying on it to drive revenue growth. That could be good news over the long term if the AI bubble bursts.",
      url: "https://finnhub.io/api/news?id=196f4e863bfa0e9ce33d54c6cf6a045ffd54215580387ab39803045c4f3bec49",
    },
    {
      category: "company",
      datetime: 1780781580,
      headline:
        "Tesla Robotaxi takes a big step toward Elon Musk's ultimate vision",
      id: 140553926,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Tesla Robotaxi has been on a long road, and after surpassing 1.7 million paid miles traveled earlier this year, Tesla sees a much smoother road ahead for its tentpole technology. Tesla bulls point to autonomous driving technology as the missing piece that will unlock the company's true valuation. ...",
      url: "https://finnhub.io/api/news?id=15e6c59f3606587ebaf000d0a384a90e537a90c45d8b2fca461acc54b7bc93c8",
    },
    {
      category: "company",
      datetime: 1780776002,
      headline:
        "Tesla Sales in China Are Popping, But That Means Nothing If You Can’t Stomach TSLA Stock’s Absurd P/E Ratio",
      id: 140556890,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Tesla China sales jumped almost 40% in May as its FSD software rolled out globally. Here's why TSLA stock still belongs on your watch list now.",
      url: "https://finnhub.io/api/news?id=1fb3331b3dbeb89b03b11f9a54d3c8881847d90c9e920fdd79dc439a46e4e40b",
    },
    {
      category: "company",
      datetime: 1780770300,
      headline: "Should Investors Sell Tesla Stock to Buy SpaceX?",
      id: 140552388,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "A SpaceX IPO could fundamentally change how investors perceive Tesla's stock.",
      url: "https://finnhub.io/api/news?id=657957c0f26550ee5689b5a0066def829ab45f89af8ba066f8137da4acf454b8",
    },
    {
      category: "company",
      datetime: 1780767071,
      headline:
        "Elon Musk Says Tesla, SpaceX's Terafab Will Be Grimes County's Largest Revenue Driver As SpaceX Defends Tax Deal",
      id: 140552404,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "SpaceX and Tesla Inc. CEO Elon Musk on Wednesday said the EV giant’s Terafab chip fabrication facility in Grimes County, Texas, would become the county’s largest source of revenue. Terafab To Account For 25% Tax Revenue In a response to...",
      url: "https://finnhub.io/api/news?id=def7839a25463813e04b87b874e195ce56686fa4f10189a53332f18ea4bdd748",
    },
    {
      category: "company",
      datetime: 1780763100,
      headline: "The Biggest IPOs in History -- and How They Performed",
      id: 140551166,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "There were some clunkers and expected early stumbles. By and large, though, most have done pretty well.",
      url: "https://finnhub.io/api/news?id=9f6e7136d2f265bf07e1cf37380059735cd4fb8667773bf6f8040f0f40c93e74",
    },
    {
      category: "company",
      datetime: 1780759243,
      headline: "JPMorgan sets jaw-dropping Tesla stock price target",
      id: 140549770,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "For the better part of a decade, JPMorgan was one of Tesla's most reliable institutional bears. Ryan Brinkman, who covered the stock for the bank since 2015, told investors to sell through earnings beats, record highs, and multiple cycles of Wall Street enthusiasm. His final target of $145, ...",
      url: "https://finnhub.io/api/news?id=acb8a612f781209b2ea6de7c883c5b9ea3daeacf43ec2661eb99c9663f062eb2",
    },
    {
      category: "company",
      datetime: 1780756980,
      headline:
        "The \"Magnificent Seven's\" Capex Spending Spree Has Given Birth to 2 Millionaire-Maker Stocks Hiding in Plain Sight. Here's the Best of the Bunch",
      id: 140549736,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Major hyperscalers in the U.S. are going to spend a significantly higher amount on building AI infrastructure this year, and that's great news for Nvidia and Sandisk.",
      url: "https://finnhub.io/api/news?id=95e17f2d71263f12840232c5f4e696ce6bdb269131d51babec36596c367398ff",
    },
    {
      category: "company",
      datetime: 1780750500,
      headline:
        "Tesla’s EV Rebound Leaves Rivian and Lucid Facing a Tougher Investor Test",
      id: 140559155,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "U.S. EV sales fell 27% in Q1 2026 after federal tax credits ended, creating diverging outlooks for Rivian, Lucid, and Tesla amid continued global EV growth.",
      url: "https://finnhub.io/api/news?id=1f7be2114628db788dda4a8759d059e57a6fd724e524543c2915c4915b86dfd8",
    },
    {
      category: "company",
      datetime: 1780743360,
      headline:
        "Prediction: The SpaceX IPO Will Be the Greatest Fleecing of Retail Investors We've Ever Witnessed",
      id: 140548291,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Historical and structural deficiencies have laid the ultimate trap for everyday investors.",
      url: "https://finnhub.io/api/news?id=fbd5026c581c4a262401c0c0b6bc202f99c755ee83b8af2dd66557a08419fa50",
    },
    {
      category: "company",
      datetime: 1780741809,
      headline:
        "Elon Musk is poised to become the first trillionaire. Just how much money is $1 trillion?",
      id: 140548315,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Elon Musk is poised to become the world’s first trillionaire. It’s a staggering amount of wealth never seen before in the history of human commerce.",
      url: "https://finnhub.io/api/news?id=9da0c806419368cd3606b262c5f06be6dc1343f3d1277a9775eae37ddf592b1e",
    },
    {
      category: "company",
      datetime: 1780741560,
      headline:
        "Elon Musk bullet-proofed his $1 trillion ‘Mars-shot’ pay at SpaceX after the epic battle over his $56 billion moonshot at Tesla",
      id: 140549035,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "The CEO will have almost complete control of his Texas-based space company, without colonizing Mars or building a single non-Earth data center.",
      url: "https://finnhub.io/api/news?id=f42917938761a45f7790493e8cc390a4d57147d59c0981e9eb1299833e9699ed",
    },
    {
      category: "company",
      datetime: 1780737000,
      headline:
        "The SpaceX IPO Is the Biggest in History. That Doesn't Automatically Make It a Good Investment.",
      id: 140547799,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "The SpaceX IPO is huge in terms of both buzz and size, but neither factor guarantees positive outcomes for investors.",
      url: "https://finnhub.io/api/news?id=3ee810a78bd242b33aa6ea46d30b40305d91f06c42c278c50885150979d20174",
    },
    {
      category: "company",
      datetime: 1780724174,
      headline: "Why Tesla (TSLA) Shares Are Trading Lower Today",
      id: 140546673,
      image:
        "https://s.yimg.com/rz/stage/p/yahoo_finance_en-US_h_p_finance_2.png",
      related: "TSLA",
      source: "Yahoo",
      summary:
        "Shares of electric vehicle pioneer Tesla (NASDAQ:TSLA) fell 6.9% in the afternoon session after reports emerged that the company pushed its next-generation Roadster demo to August.",
      url: "https://finnhub.io/api/news?id=b073264bdda5437799a3a1b2f45e527ea62e49353d21dafb1ae7bea70c76cd8f",
    },
  ];
