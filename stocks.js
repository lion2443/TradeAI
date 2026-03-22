// ── API Key (kept for backup, app uses Yahoo Finance) ────────
export const FINNHUB_API_KEY = "d6njur1r01qodk6056e0d6njur1r01qodk6056eg";
// ─────────────────────────────────────────────────────────────

// Just symbol + name — everything else fetched automatically from Yahoo Finance!
// To add ANY new stock, just add one line here. That's it!
export const ALL_STOCKS = [
  { symbol:"AAPL",  name:"Apple"             },
  { symbol:"MSFT",  name:"Microsoft"          },
  { symbol:"NVDA",  name:"Nvidia"             },
  { symbol:"AMD",   name:"AMD"                },
  { symbol:"INTC",  name:"Intel"              },
  { symbol:"CSCO",  name:"Cisco"              },
  { symbol:"ORCL",  name:"Oracle"             },
  { symbol:"CRM",   name:"Salesforce"         },
  { symbol:"ADBE",  name:"Adobe"              },
  { symbol:"PLTR",  name:"Palantir"           },
  { symbol:"AVGO",  name:"Broadcom"           },
  { symbol:"SNOW",  name:"Snowflake"          },
  { symbol:"DDOG",  name:"Datadog"            },
  { symbol:"CRWD",  name:"CrowdStrike"        },
  { symbol:"NOW",   name:"ServiceNow"         },
  { symbol:"PANW",  name:"Palo Alto Networks" },
  { symbol:"AMAT",  name:"Applied Materials"  },
  { symbol:"MU",    name:"Micron Technology"  },
  { symbol:"QCOM",  name:"Qualcomm"           },
  { symbol:"TXN",   name:"Texas Instruments"  },
  { symbol:"IBM",   name:"IBM"                },
  { symbol:"WDAY",  name:"Workday"            },
  { symbol:"INTU",  name:"Intuit"             },
  { symbol:"LRCX",  name:"Lam Research"       },
  { symbol:"KLAC",  name:"KLA Corp"           },
  { symbol:"GOOGL", name:"Alphabet"           },
  { symbol:"META",  name:"Meta Platforms"     },
  { symbol:"NFLX",  name:"Netflix"            },
  { symbol:"DIS",   name:"Walt Disney"        },
  { symbol:"CMCSA", name:"Comcast"            },
  { symbol:"T",     name:"AT&T"               },
  { symbol:"VZ",    name:"Verizon"            },
  { symbol:"TMUS",  name:"T-Mobile"           },
  { symbol:"AMZN",  name:"Amazon"             },
  { symbol:"TSLA",  name:"Tesla"              },
  { symbol:"WMT",   name:"Walmart"            },
  { symbol:"COST",  name:"Costco"             },
  { symbol:"NKE",   name:"Nike"               },
  { symbol:"MCD",   name:"McDonald's"         },
  { symbol:"UBER",  name:"Uber"               },
  { symbol:"F",     name:"Ford Motor"         },
  { symbol:"GM",    name:"General Motors"     },
  { symbol:"RIVN",  name:"Rivian"             },
  { symbol:"SBUX",  name:"Starbucks"          },
  { symbol:"HD",    name:"Home Depot"         },
  { symbol:"LOW",   name:"Lowe's"             },
  { symbol:"TGT",   name:"Target"             },
  { symbol:"BKNG",  name:"Booking Holdings"   },
  { symbol:"ABNB",  name:"Airbnb"             },
  { symbol:"DASH",  name:"DoorDash"           },
  { symbol:"KO",    name:"Coca-Cola"          },
  { symbol:"PEP",   name:"PepsiCo"            },
  { symbol:"LULU",  name:"Lululemon"          },
  { symbol:"ROST",  name:"Ross Stores"        },
  { symbol:"YUM",   name:"Yum! Brands"        },
  { symbol:"JPM",   name:"JPMorgan Chase"     },
  { symbol:"BAC",   name:"Bank of America"    },
  { symbol:"GS",    name:"Goldman Sachs"      },
  { symbol:"V",     name:"Visa"               },
  { symbol:"MA",    name:"Mastercard"         },
  { symbol:"COIN",  name:"Coinbase"           },
  { symbol:"PYPL",  name:"PayPal"             },
  { symbol:"SQ",    name:"Block"              },
  { symbol:"MSTR",  name:"MicroStrategy"      },
  { symbol:"SOFI",  name:"SoFi"               },
  { symbol:"WFC",   name:"Wells Fargo"        },
  { symbol:"MS",    name:"Morgan Stanley"     },
  { symbol:"BLK",   name:"BlackRock"          },
  { symbol:"SCHW",  name:"Charles Schwab"     },
  { symbol:"AXP",   name:"American Express"   },
  { symbol:"COF",   name:"Capital One"        },
  { symbol:"JNJ",   name:"Johnson & Johnson"  },
  { symbol:"UNH",   name:"UnitedHealth"       },
  { symbol:"LLY",   name:"Eli Lilly"          },
  { symbol:"PFE",   name:"Pfizer"             },
  { symbol:"ABBV",  name:"AbbVie"             },
  { symbol:"MRNA",  name:"Moderna"            },
  { symbol:"TMO",   name:"Thermo Fisher"      },
  { symbol:"ABT",   name:"Abbott Labs"        },
  { symbol:"ISRG",  name:"Intuitive Surgical" },
  { symbol:"AMGN",  name:"Amgen"              },
  { symbol:"GILD",  name:"Gilead Sciences"    },
  { symbol:"VRTX",  name:"Vertex Pharma"      },
  { symbol:"REGN",  name:"Regeneron"          },
  { symbol:"CVS",   name:"CVS Health"         },
  { symbol:"XOM",   name:"ExxonMobil"         },
  { symbol:"CVX",   name:"Chevron"            },
  { symbol:"OXY",   name:"Occidental"         },
  { symbol:"COP",   name:"ConocoPhillips"     },
  { symbol:"SLB",   name:"Schlumberger"       },
  { symbol:"CAT",   name:"Caterpillar"        },
  { symbol:"BA",    name:"Boeing"             },
  { symbol:"GE",    name:"GE Aerospace"       },
  { symbol:"LMT",   name:"Lockheed Martin"    },
  { symbol:"HON",   name:"Honeywell"          },
  { symbol:"UPS",   name:"UPS"                },
  { symbol:"RTX",   name:"RTX Corp"           },
  { symbol:"DE",    name:"John Deere"         },
  { symbol:"FDX",   name:"FedEx"              },
  { symbol:"NOC",   name:"Northrop Grumman"   },
];

// Sector colors — used when profile loads from Yahoo
export const SECTOR_COLORS = {
  "Technology":            "#6366f1",
  "Communication Services":"#ec4899",
  "Consumer Cyclical":     "#f59e0b",
  "Consumer Defensive":    "#f59e0b",
  "Financial Services":    "#10b981",
  "Healthcare":            "#06b6d4",
  "Energy":                "#f97316",
  "Industrials":           "#8b5cf6",
  "Basic Materials":       "#a78bfa",
  "Real Estate":           "#14b8a6",
  "Utilities":             "#84cc16",
  "Unknown":               "#556",
};

export const getSectorColor = (sector) =>
  SECTOR_COLORS[sector] ?? SECTOR_COLORS["Unknown"];

export const getDipScore = (change, vix) => {
  const c = parseFloat(change), v = parseFloat(vix);
  let score = 0;
  if (c <= -1.0) score += 30;
  if (c <= -1.5) score += 20;
  if (c <= -2.0) score += 20;
  if (v >= 20)   score += 15;
  if (v >= 25)   score += 10;
  if (v >= 30)   score += 5;
  return Math.min(score, 100);
};

export const getSignal = (score) => {
  if (score >= 70) return { label:"STRONG BUY", color:"#00ff88", bg:"rgba(0,255,136,0.12)" };
  if (score >= 45) return { label:"WATCH",      color:"#ffd700", bg:"rgba(255,215,0,0.12)"  };
  return              { label:"HOLD",       color:"#3a3a3a", bg:"rgba(40,40,40,0.5)"    };
};