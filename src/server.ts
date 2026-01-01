import cors from 'cors';
import express, { type Request, type Response } from 'express';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false })); // Critical for USSD
app.use(cors());

// Mock Data (In a real app, this comes from a DB)
const MARKET_PRICES: any = {
    'Yam': { 'Mile 12': 'N2,500', 'Bodija': 'N1,800' },
    'Rice': { 'Mile 12': 'N60,000', 'Bodija': 'N58,000' }
};

app.post('/ussd', (req: Request, res: Response) => {
    // 1. Destructure the payload from Africa's Talking
    console.log(req.body)
    const { sessionId, serviceCode, phoneNumber, text } = req.body;

    console.log(`Session: ${sessionId} | Phone: ${phoneNumber} | Input: ${text}`);

    let response = '';

    // 2. The State Machine
    // We split the text string to know "how deep" the user is in the menu
    // text == "" -> Main Menu
    // text == "1" -> Level 1 (Check Prices)
    // text == "1*1" -> Level 2 (Select Market for Crop 1)
    
    if (text === '') {
        // LEVEL 0: Main Menu
        response = `CON Welcome to FarmConnect
        1. Check Market Prices
        2. My Profile`;
    } 
    else if (text === '1') {
        // LEVEL 1: Select Crop
        response = `CON Select a Crop:
        1. Yam
        2. Rice`;
    } 
    else if (text === '2') {
        // LEVEL 1: Profile
        response = `END Your phone number is ${phoneNumber}`;
    }
    else if (text === '1*1') {
        // LEVEL 2: User selected 'Check Prices' -> 'Yam'
        response = `CON Select Market for Yam:
        1. Mile 12 (Lagos)
        2. Bodija (Ibadan)`;
    }
    else if (text === '1*2') {
        // LEVEL 2: User selected 'Check Prices' -> 'Rice'
        response = `CON Select Market for Rice:
        1. Mile 12 (Lagos)
        2. Bodija (Ibadan)`;
    }
    else if (text.startsWith('1*1*')) {
        // LEVEL 3: Final Price Check for YAM
        const selection = text.split('*')[2]; // Get the 3rd input
        if (selection === '1') {
            response = `END Current Yam Price at Mile 12: ${MARKET_PRICES['Yam']['Mile 12']}`;
        } else {
            response = `END Current Yam Price at Bodija: ${MARKET_PRICES['Yam']['Bodija']}`;
        }
    }
    else if (text.startsWith('1*2*')) {
        // LEVEL 3: Final Price Check for RICE
        const selection = text.split('*')[2];
        if (selection === '1') {
            response = `END Current Rice Price at Mile 12: ${MARKET_PRICES['Rice']['Mile 12']}`;
        } else {
            response = `END Current Rice Price at Bodija: ${MARKET_PRICES['Rice']['Bodija']}`;
        }
    }
    else {
        response = `END Invalid selection. Please try again.`;
    }

    // 3. Send Response
    // We must set Content-Type to plain text
    res.set('Content-Type', 'text/plain');
    res.send(response);
});

app.listen(PORT, () => {
    console.log(`🚀 USSD Server running on port ${PORT}`);
});
