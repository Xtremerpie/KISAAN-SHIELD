import { Link } from 'react-router-dom';
import {
  Activity,
  Bot,
  Cpu,
  HelpCircle,
  Phone,
  ShoppingBasket,
  Sprout,
} from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton';

export function HelpPage() {
  const guides = [
    {
      icon: HelpCircle,
      title: 'How to Use KISAAN SHIELD',
      steps: [
        'Choose Punjabi, Hindi, or English from Settings anytime.',
        'Open the 4 main modules from the Home screen: Mandi Community, KISAAN BAZAAR, Agricultural Helper, or Field Monitoring.',
        'Tap "Listen" on guides or use Kisaan AI voice input if you prefer speaking instead of typing.',
      ],
    },
    {
      icon: ShoppingBasket,
      title: 'How to Access KISAAN BAZAAR',
      steps: [
        'Open KISAAN BAZAAR (Farm2Fork) from the Home card or footer.',
        'Click "Visit KISAAN BAZAAR", "Start Selling", or "Explore Products" to open the dedicated marketplace.',
        'Farmers can add crops with photos and prices; buyers can compare listings and place orders.',
      ],
    },
    {
      icon: Sprout,
      title: 'How to Register Your Crops',
      steps: [
        'Go to Mandi Community → My Crops.',
        'Enter your crop name, variety, area, land unit (Acres, Hectares, or regional Bigha), and expected harvest period.',
        'Save your record and edit or remove crops whenever your field plan changes.',
      ],
    },
    {
      icon: Bot,
      title: 'How to Use Kisaan AI',
      steps: [
        'Open Kisaan AI from the Home page or microphone shortcut.',
        'Tap the Microphone button to speak your question in Punjabi, Hindi, or English, or type in the box.',
        'Review the recognized text, tap Ask Kisaan AI, and tap Listen to hear the response read aloud.',
      ],
    },
    {
      icon: Cpu,
      title: 'How to Connect an IoT Field Monitoring Device',
      steps: [
        'Open Field Monitoring and sign in to register your ESP8266 NodeMCU or ESP32 device.',
        'Note your Device ID and configure your microcontroller to send Wi-Fi POST requests to /api/sensor-ingest with your device token.',
        'Once connected, live soil moisture, temperature, humidity, and light readings appear separately from Demo Mode.',
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Help & Support
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Short, practical step-by-step instructions for farmers and exhibition visitors.
          </p>
        </div>
        <SpeakButton text="Welcome to KISAAN SHIELD Help. You can use Mandi Community to talk to local farmers, KISAAN BAZAAR to sell crops, Agricultural Helper for government schemes and crop guides, and Field Monitoring for soil sensors." />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {guides.map((g) => (
          <section key={g.title} className="ks-card space-y-3 p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <g.icon className="h-5 w-5 text-brand-700 dark:text-brand-400" />
              <span>{g.title}</span>
            </h2>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
              {g.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </section>
        ))}

        {/* Quick FAQ & Helpline */}
        <section className="ks-card space-y-3 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Phone className="h-5 w-5 text-brand-700 dark:text-brand-400" />
            <span>Official Farmer Support & FAQs</span>
          </h2>
          <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <p>
              <strong>Do I need an account to browse?</strong> No. Crop Knowledge, Government Services, and Demo Field Monitor work without login. Sign in to post in Mandi Community, save crops, or register an IoT device.
            </p>
            <p>
              <strong>Official Kisan Call Centre (Toll-Free):</strong>{' '}
              <a href="tel:18001801551" className="font-bold text-brand-700 underline dark:text-brand-400">
                1800-180-1551
              </a>{' '}
              (6 AM – 10 PM daily).
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link to="/kisaan-ai" className="ks-btn-primary py-2 text-xs">
                Ask Kisaan AI
              </Link>
              <Link to="/architecture" className="ks-btn-secondary py-2 text-xs">
                <Activity className="h-3.5 w-3.5" /> System Architecture
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
