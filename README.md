

# SkyCast-AI

SkyCast-AI is a simple, modern weather app that shows you the current weather, a 5-day forecast, and weather analytics for any city. It uses artificial intelligence for insights and has a clean, easy-to-use interface.

---

## What Technologies Were Used?

- **Frontend:**
  - React (JavaScript library for building user interfaces)
  - TypeScript (typed superset of JavaScript)
  - CSS (for styling)
- **Backend:**
  - Python
  - Flask (web server framework)
- **APIs:**
  - OpenWeatherMap (for real weather data)
  - Groq (for AI-powered features)
- **Other:**
  - Node.js and npm (for running and managing frontend)
  - REST (for communication between frontend and backend)

---

## How to Run the Project (Step by Step)

### 1. Download the Project
If you haven’t already, download or clone the repository:
```
git clone https://github.com/nurdillayevaarai-dev/SkyCast-AI.git
cd SkyCast-AI
```

### 2. Install All Dependencies

- **Frontend:**
  1. Open a terminal in the project folder.
  2. Run:
     ```
     npm install
     ```
- **Backend:**
  1. Make sure you have Python installed (version 3.8 or higher recommended).
  2. In the same folder, run:
     ```
     pip install -r requirements.txt
     ```

### 3. Add Your API Keys

Create a file named `.env` in the main project folder (where `run.py` is). Add your API keys like this:
```
OPENWEATHER_API_KEY=your_openweather_api_key
GROQ_API_KEY=your_groq_api_key
```
**Do not share or upload your .env file!**

### 4. Start the Backend (Server)

In the terminal, run:
```
python run.py
```
This will start the backend server (Flask) on port 5000 by default.


### 5. Start the Frontend (User Interface)

If you are using Vite (default for this project), the frontend runs on port 5173.

Open a new terminal window in the same folder and run:
```
npm start
```
or (if using Vite):
```
npm run dev
```
This will start the React app. By default, it opens at [http://localhost:5173](http://localhost:5173).

**Note:**
- The backend (Flask) runs on a different port (usually 5000).
- Make sure your frontend is configured to send API requests to the correct backend port (see `utils/weatherApi.ts` or your environment settings).


---

## How to Use

1. Open [http://localhost:5173](http://localhost:5173) in your browser (or the port shown in your terminal).
2. Register a new account or log in.
3. Enter a city name to see the current weather and forecast.
4. Explore analytics, cyclone map, and your search history.
5. Log out or manage your account in the account panel.

---

## Project Structure (Folders)

- `components/` — All React UI components
- `server/` — Python Flask backend (API, authentication, database)
- `utils/` — Helper functions for API and analytics
- `weather_data.csv` — Example weather data
- `run.py` — Main backend file
- `.env` — Your API keys (not included in the repo)

---

## License
MIT
