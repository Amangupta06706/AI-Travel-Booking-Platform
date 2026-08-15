const { GoogleGenerativeAI } = require('@google/generative-ai');
const Flight = require('../models/Flight');
const Hotel = require('../models/Hotel');
const Bus = require('../models/Bus');

class AIService {
  constructor() {
    this.apiKey = process.env.AI_API_KEY;
    this.hasKey = !!this.apiKey;

    if (this.hasKey) {
      this.genAI = new GoogleGenerativeAI(this.apiKey);
    }
  }

  /**
   * AI Chat Assistant response
   */
  async getChatResponse(message, history = []) {
    if (!this.hasKey) {
      return this._fallbackChatResponse(message);
    }

    try {
      const model = this.genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' }
      });

      const systemPrompt = `
You are the TravelEase AI Assistant, a friendly and expert travel bot.
Analyze the user's message and optional chat history. Extract travel requirements and output a JSON response.
Determine if they want to search for flights, hotels, or buses, or if they want a general conversation.

You MUST respond strictly in the following JSON format:
{
  "text": "Your helpful text response. If recommending options, explain WHY you recommend them.",
  "action": "SEARCH_FLIGHTS" | "SEARCH_HOTELS" | "SEARCH_BUSES" | "NONE",
  "searchParams": {
    "from": "source city (for flights/buses)",
    "to": "destination city (for flights/buses)",
    "location": "city/hotel location (for hotels)",
    "departureDate": "YYYY-MM-DD",
    "budget": number,
    "passengers": number
  },
  "recommendations": [
    {
      "type": "FLIGHT" | "HOTEL" | "BUS",
      "id": "item_mongo_id (if you have context, else omit)",
      "title": "Airline / Hotel Name / Bus Operator",
      "details": "Details like departure times, amenities, ratings",
      "price": number
    }
  ]
}

Available Data Context:
- Flights exist between: Delhi (DEL), Mumbai (BOM), Bangalore (BLR), Goa (GOI).
- Hotels exist in: Mumbai, Delhi, Jaipur, Goa. (Taj Mahal Palace, Novotel Juhu, Leela Palace Delhi, Red Fox Delhi, Rambagh Palace Jaipur, Zuri White Sands Goa).
- Buses exist between: Delhi, Jaipur, Mumbai, Pune, Agra.
Keep your recommendations matching these cities/destinations. If the user asks for something outside, guide them.
`;

      const contents = [
        { role: 'user', parts: [{ text: systemPrompt }] }
      ];

      // Add history
      history.forEach(h => {
        contents.push({
          role: h.sender === 'user' ? 'user' : 'model',
          parts: [{ text: h.text }]
        });
      });

      contents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      const result = await model.generateContent({ contents });
      const responseText = result.response.text();
      return JSON.parse(responseText);
    } catch (error) {
      console.error('Gemini API error, using AI fallback:', error);
      return this._fallbackChatResponse(message);
    }
  }

  /**
   * AI Trip Plan generator
   */
  async generateTripPlan(params) {
    const { destination, budget, days, startDate, travelers, preferences } = params;

    if (!this.hasKey) {
      return this._fallbackTripPlan(params);
    }

    try {
      const model = this.genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' }
      });

      const prompt = `
Create a complete, premium, day-by-day travel itinerary for a trip to ${destination}.
Details:
- Duration: ${days} Days
- Budget Category / Total budget: ${budget} INR
- Starting Date: ${startDate}
- Travelers: ${travelers}
- Style/Preferences: ${preferences || 'Balanced'}

You MUST respond strictly in the following JSON format:
{
  "destination": "${destination}",
  "totalEstimatedCost": number,
  "budgetStatus": "Within Budget" | "Tight Budget" | "Luxury Level",
  "itinerary": [
    {
      "day": number,
      "title": "Day theme",
      "activities": [
        {
          "time": "Morning/Afternoon/Evening",
          "activity": "Activity description",
          "cost": number
        }
      ],
      "foodRecommendations": ["Dish/Restaurant name"]
    }
  ],
  "recommendedTravel": {
    "flightOrBus": "Details of transit recommendations",
    "hotel": "Details of recommended hotel accommodation"
  },
  "travelTips": ["Tip 1", "Tip 2"]
}
`;

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      return JSON.parse(responseText);
    } catch (error) {
      console.error('Gemini Trip Plan error, using fallback:', error);
      return this._fallbackTripPlan(params);
    }
  }

  /**
   * Fallback rule-based NLP parser (for offline / mock use)
   */
  async _fallbackChatResponse(message) {
    const msg = message.toLowerCase();
    
    // Default response structure
    const result = {
      text: "I am the TravelEase AI Assistant. I can help you search flights, hotels, and buses or plan your trip. How can I help you today?",
      action: "NONE",
      searchParams: {},
      recommendations: []
    };

    // 1. Flight search intent
    if (msg.includes('flight') || msg.includes('fly') || (msg.includes('delhi') && msg.includes('mumbai') && !msg.includes('bus'))) {
      result.action = "SEARCH_FLIGHTS";
      const from = msg.includes('delhi') ? 'Delhi (DEL)' : msg.includes('mumbai') ? 'Mumbai (BOM)' : msg.includes('bangalore') ? 'Bangalore (BLR)' : 'Delhi (DEL)';
      const to = msg.includes('mumbai') && !msg.includes('from mumbai') ? 'Mumbai (BOM)' : msg.includes('goa') ? 'Goa (GOI)' : msg.includes('bangalore') ? 'Bangalore (BLR)' : 'Mumbai (BOM)';
      const budgetMatch = msg.match(/(?:under|below|₹|\$)\s*(\d+)/);
      const budget = budgetMatch ? parseInt(budgetMatch[1]) : 8000;

      result.searchParams = {
        from,
        to,
        departureDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Tomorrow
        budget
      };
      
      result.text = `I understand you want to search for flights from ${from} to ${to}. I have automatically configured a flight search for tomorrow with a target budget under ₹${budget}. You can click "View Search Results" to see live options.`;
      
      result.recommendations = [
        {
          type: "FLIGHT",
          title: "Indigo 6E-204",
          details: `Depart: 7:30 AM | Direct | 2h 15m. Recommended for its excellent on-time record and budget pricing.`,
          price: 4900
        }
      ];
      return result;
    }

    // 2. Hotel search intent
    if (msg.includes('hotel') || msg.includes('stay') || msg.includes('room') || msg.includes('resort')) {
      result.action = "SEARCH_HOTELS";
      const location = msg.includes('mumbai') ? 'Mumbai' : msg.includes('delhi') ? 'Delhi' : msg.includes('goa') ? 'Goa' : msg.includes('jaipur') ? 'Jaipur' : 'Goa';
      const budgetMatch = msg.match(/(?:under|below|₹|\$)\s*(\d+)/);
      const budget = budgetMatch ? parseInt(budgetMatch[1]) : 5000;

      result.searchParams = {
        location,
        budget
      };

      result.text = `I have found great hotel options in ${location} for you. Recommending options under ₹${budget} per night. Click "View Hotels" to select your room.`;
      
      if (location === 'Goa') {
        result.recommendations = [
          {
            type: "HOTEL",
            title: "Zuri White Sands Goa Resort",
            details: "4.6★ Beachfront Resort | Free WiFi, Pool. Excellent value for beach lovers.",
            price: 8500
          }
        ];
      } else if (location === 'Delhi') {
        result.recommendations = [
          {
            type: "HOTEL",
            title: "Red Fox Hotel Delhi Airport",
            details: "4.1★ Smart Budget Hotel | Near Airport | Free WiFi. Recommended for travelers looking for proximity to the terminal.",
            price: 3500
          }
        ];
      } else {
        result.recommendations = [
          {
            type: "HOTEL",
            title: "Novotel Mumbai Juhu Beach",
            details: "4.4★ direct beach access and infinity pool.",
            price: 7500
          }
        ];
      }
      return result;
    }

    // 3. Bus search intent
    if (msg.includes('bus') || msg.includes('travel by road') || msg.includes('jaipur')) {
      result.action = "SEARCH_BUSES";
      const from = msg.includes('delhi') ? 'Delhi' : 'Delhi';
      const to = msg.includes('jaipur') ? 'Jaipur' : msg.includes('pune') ? 'Pune' : 'Jaipur';
      const budgetMatch = msg.match(/(?:under|below|₹|\$)\s*(\d+)/);
      const budget = budgetMatch ? parseInt(budgetMatch[1]) : 1000;

      result.searchParams = {
        from,
        to,
        departureDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        budget
      };

      result.text = `I found bus schedules from ${from} to ${to}. Setting up bus search under ₹${budget}. You can pick your seats on our interactive layout.`;
      result.recommendations = [
        {
          type: "BUS",
          title: "Zingbus A/C Sleeper",
          details: "4.2★ Rated | Leaves 9:30 PM | Charging Ports & Blankets. Recommended for overnight comfort.",
          price: 850
        }
      ];
      return result;
    }

    return result;
  }

  /**
   * Fallback rule-based trip planner (for offline / mock use)
   */
  _fallbackTripPlan(params) {
    const { destination, budget, days = 3, startDate, travelers } = params;
    const daysNum = Number(days);
    
    // Generate simple dynamic daily schedule
    const itinerary = [];
    const attractions = {
      delhi: ['India Gate & War Memorial', 'Humayun\'s Tomb & Red Fort', 'Connaught Place shopping'],
      jaipur: ['Hawa Mahal & City Palace', 'Amber Fort elephant ride', 'Bapu Bazaar jewelry shopping'],
      goa: ['Baga Beach water sports', 'Old Goa Basilica of Bom Jesus', 'Anjuna beach flea market'],
      mumbai: ['Gateway of India & Taj Palace', 'Marine Drive sunset walk', 'Colaba shopping & Cafe Leopold'],
      default: ['Scenic sightseeing spots', 'Local heritage sites', 'Shopping & local markets']
    };

    const destLower = destination.toLowerCase();
    const spots = attractions[destLower] || attractions.default;

    for (let d = 1; d <= daysNum; d++) {
      const spot = spots[(d - 1) % spots.length];
      itinerary.push({
        day: d,
        title: `Explore ${destination} - Day ${d}`,
        activities: [
          { time: "Morning", activity: `Visit the landmark: ${spot}`, cost: 200 },
          { time: "Afternoon", activity: `Savor authentic local delicacies at popular food joints`, cost: 400 },
          { time: "Evening", activity: `Relaxing walk and enjoying local markets of ${destination}`, cost: 100 }
        ],
        foodRecommendations: [`Local Speciality Dish for Day ${d}`, `High-rated Traditional Restaurant`]
      });
    }

    return {
      destination,
      totalEstimatedCost: (budget ? Number(budget) * 0.8 : 5000 * daysNum) || 12000,
      budgetStatus: "Within Budget",
      itinerary,
      recommendedTravel: {
        flightOrBus: `Indigo direct flight / Zingbus Express connecting to ${destination}`,
        hotel: `Luxury Heritage Stay / Smart Premium Hotel in central ${destination}`
      },
      travelTips: [
        "Carry light clothes and stay hydrated.",
        "Book monument tickets online to skip queues.",
        "Check local transport rates beforehand to avoid overpaying."
      ]
    };
  }
}

module.exports = new AIService();
