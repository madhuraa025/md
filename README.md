# 📚 StudyHub - Student Study Planner

A beautiful, feature-rich web application designed to help students study and plan effectively. Built with vanilla HTML, CSS, and JavaScript.

## ✨ Features

### 🔐 Authentication
- Beautiful login and signup pages
- User data stored securely in browser's localStorage
- Persistent sessions

### 📊 Dashboard Overview
- Active tasks counter
- Completed tasks today
- Study sessions tracker
- Study streak counter
- Quick access buttons

### 📅 Interactive Calendar
- Month navigation
- Event management
- Visual indicators for events
- Date selection
- Add events with specific times

### ✓ Todo Lists
- Add tasks with priority levels (Low, Medium, High)
- Mark tasks as complete
- Filter by: All, Active, Completed
- Color-coded priority badges
- Delete tasks
- Persistent storage per user

### ⏱️ Pomodoro Timer
- Customizable focus time (default: 25 minutes)
- Customizable short break (default: 5 minutes)
- Customizable long break (default: 15 minutes)
- Visual circular progress indicator
- Session counter
- Automatic mode switching
- Pause and reset functionality

## 🎨 Design Features

- Modern gradient backgrounds
- Smooth animations and transitions
- Responsive design for mobile and desktop
- Card-based UI with shadows
- Color-coded elements
- Clean and intuitive interface
- Beautiful typography

## 🚀 Getting Started

1. Open `index.html` in your web browser
2. Create a new account or login
3. Start planning your study sessions!

### 🤖 Optional: Run the AI Chatbot (Python backend)

The dashboard includes a floating chat (💬). To enable AI responses, run the Flask backend:

```bash
cd server
python -m venv .venv
. .venv/Scripts/activate  # On Windows PowerShell
pip install -r requirements.txt

# Optional: enable OpenAI
setx OPENAI_API_KEY "YOUR_OPENAI_KEY"
setx OPENAI_MODEL "gpt-4o-mini"

python app.py  # starts http://localhost:8000
```

Without `OPENAI_API_KEY`, the chatbot falls back to a simple helper that echoes and guides.

## 📁 File Structure

```
website/
├── index.html          # Login/Signup page
├── dashboard.html      # Main dashboard
├── styles.css          # All styles
├── auth.js            # Authentication logic
├── dashboard.js       # Dashboard functionality
└── README.md          # Documentation
```

## 💾 Data Storage

All data is stored locally in the browser's localStorage:
- User accounts
- Todo lists
- Calendar events
- Pomodoro settings
- Study sessions
- User preferences

## 🎯 Usage Tips

1. **Calendar**: Click on any date to view/add events for that day
2. **Todos**: Use priority levels to organize your tasks
3. **Pomodoro**: Customize the timer settings to match your study style
4. **Overview**: Check your dashboard regularly to track progress

## 🌐 Browser Compatibility

Works on all modern browsers:
- Chrome
- Firefox
- Safari
- Edge

## 📱 Responsive Design

Fully responsive and works seamlessly on:
- Desktop computers
- Tablets
- Mobile phones

## 🔒 Security Note

This is a client-side application. For production use with real user data, implement proper backend authentication and database storage.

## 🎓 Perfect For

- Students managing coursework
- Anyone using the Pomodoro Technique
- People who want a simple, beautiful study planner
- Users who prefer offline-capable tools

---

**Enjoy studying with StudyHub! 📚✨**
