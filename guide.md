# How to Create a USSD Application with TypeScript & Node.js

In an era of 5G and Starlink, it’s easy to forget that a massive chunk of the global population—especially in emerging markets—still relies on "dumb phones" or struggles with expensive data plans.

This is where **USSD (Unstructured Supplementary Service Data)** shines. It’s the technology behind those `*123#` codes you dial to check your bank balance or buy airtime. It works on the most basic GSM signal, requires no internet connection, and is lightning fast.

In this tutorial, we will demystify telecom development. We will build **"FarmConnect"**, a USSD application that allows rural farmers to check real-time market prices for crops without needing a smartphone or data.

## What We Are Building

We will create a USSD Menu that handles the following flow:

1. **Welcome Screen:** User sees a menu (Check Prices / Register).
2. **Navigation:** User selects a crop (e.g., Yam, Rice).
3. **Data Retrieval:** User selects a market (e.g., Mile 12, Bodija).
4. **Result:** The system returns the current price.

## The Architecture

Unlike a typical REST API where the client controls the UI, USSD is **session-based**.

1. **The User** dials a code (`*384*...#`).
2. **The Mobile Network** forwards this to a **USSD Gateway** (we will use **Africa's Talking**).
3. **The Gateway** sends a `POST` request to your **Node.js Server**.
4. **Your Server** responds with plain text starting with `CON` (Continue) or `END` (Stop).

---

## Prerequisites

Before we write code, ensure you have:

* Node.js & npm installed.
* A free account on [Africa's Talking](https://africastalking.com/).
* [Ngrok](https://ngrok.com/) installed (to expose your localhost to the telecom network).

---

## Step 1: Project Setup

Let’s initialize a TypeScript project. Open your terminal and run:

```bash
mkdir farm-connect-ussd
cd farm-connect-ussd
npm init -y

```

Now, install the dependencies. We need `express` for the server and `cors` to handle network requests cleanly.

```bash
npm install express cors dotenv
npm install --save-dev typescript @types/express @types/cors @types/node ts-node nodemon

```

Initialize your TypeScript configuration:

```bash
npx tsc --init

```

Update your `package.json` to include a start script for easy development:

```json
"scripts": {
  "start": "nodemon src/server.ts",
  "build": "tsc"
}

```

---

## Step 2: The Server Logic

The tricky part of USSD is **State Management**. The telecom network doesn't remember "where" the user is in your menu.

Instead, it sends you a `text` string that contains **every input the user has pressed in the current session**, separated by asterisks (`*`).

* First dial: `text = ""`
* User presses 1: `text = "1"`
* User presses 1, then 2: `text = "1*2"`

Create a file `src/server.ts` and paste the following code:

```typescript
import express, { Request, Response } from 'express';
import cors from 'cors';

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

```

---

## Step 3: Going Live (Locally)

USSD providers cannot see your `localhost`. We need to tunnel your port to the internet.

1. Start your server:
```bash
npm start

```


2. In a separate terminal, run Ngrok:
```bash
ngrok http 3000

```


3. Copy the HTTPS forwarding URL (e.g., `https://a1b2-c3d4.ngrok-free.app`).



![Terminal showing the server running and the Ngrok URL](./images/ngrok%20and%20server.png)

---

## Step 4: Connecting to the Sandbox

Now, we wire everything up using the Africa's Talking Sandbox. This simulates a real telecom network for free.

1. Log in to your [Africa's Talking Dashboard](https://africastalking.com).
2. Switch the toggle at the top from **Live** to **Sandbox**.
3. Navigate to **USSD** > **Create Channel**.
4. Enter a channel number (e.g., `1234` so the code is `*384*1234#`). Use one from the suggestion list if the one you want is taken.
5. In the **Callback URL** field, paste your Ngrok URL followed by your route:
`https://your-ngrok-url.app/ussd`

![Create Channel form with Callback URL](./images/create%20channel%20form.png)



---

## Step 5: The Moment of Truth

We can't dial this on a real phone because it's a Sandbox code, but we can use the simulator.

1. Click the **"Launch Simulator"** button in the dashboard.
2. Enter any fake phone number.
3. Type your code: `*384*1234#`
4. Interact with the menu!

![Simulator showing the FarmConnect welcome menu](./images/simulator.png)

---

## Conclusion & Next Steps

Congratulations! You have just built a functional telecom application. The beauty of USSD is its accessibility—you just opened up your digital service to millions of users who don't have smartphones.

**To take this further:**

1. **Add a Database:** Replace the `MARKET_PRICES` object with a MongoDB or PostgreSQL query (using Drizzle ORM or Prisma).
2. **Session Caching:** For complex apps, the `text` string gets messy. Use Redis to store user state (`userId: { step: 'ASK_NAME' }`) so you don't have to parse long strings.
3. **Deployment:** Deploy your Express app to Railway or Render, update the Callback URL in Africa's Talking, and you're online 24/7.

Happy Coding!

---

## Get the Full Source Code

Want to dive deeper or use this as a starting point for your own project?

**[⭐ Star the GitHub Repository](https://github.com/koredeycode/farm-connect-ussd)**

Clone, fork, and contribute! If you found this tutorial helpful, give the repo a star—it helps more developers discover USSD development.

---