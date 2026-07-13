const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { Link } from "react-router-dom";
import { GraduationCap, CheckCircle2, Clock, FileText, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const features = [
  { icon: CheckCircle2, title: "Track Clearance Status", desc: "Monitor your progress across all 12 departments in real time.", color: "text-emerald-600 bg-emerald-50" },
  { icon: Clock, title: "Fast Processing", desc: "Automated routing ensures officers review your application promptly.", color: "text-blue-600 bg-blue-50" },
  { icon: FileText, title: "Digital Certificate", desc: "Download your official clearance certificate instantly upon full approval.", color: "text-violet-600 bg-violet-50" },
  { icon: Shield, title: "Secure & Official", desc: "All records are securely stored and verified by the registrar's office.", color: "text-amber-600 bg-amber-50" },
];

export default function Welcome() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-sky-700 flex flex-col">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 lg:px-12 py-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl overflow-hidden bg-white flex items-center justify-center">
            <img src="https://media.db.com/images/public/6a354dc03c153949f8f268b1/0cc931196_download.png" alt="Elizade University" className="w-full h-full object-contain" />
          </div>
          <span className="font-bold text-white text-lg tracking-tight">Elizade University</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/student-login">
            <Button variant="ghost" className="text-white hover:bg-white/10 hover:text-white h-9 px-4 text-sm font-medium">
              Log in
            </Button>
          </Link>
          <Link to="/student-register">
            <Button className="bg-white text-blue-900 hover:bg-white/90 h-9 px-4 text-sm font-semibold">
              Get Started
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur text-white text-xs font-medium px-4 py-1.5 rounded-full mb-6 border border-white/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Elizade University Clearance System
          </div>
          <h1 className="text-4xl lg:text-6xl font-extrabold text-white leading-tight mb-5 max-w-3xl mx-auto">
            Graduate Faster with<br />
            <span className="text-sky-300">Automated Clearance</span>
          </h1>
          <p className="text-blue-100 text-lg max-w-xl mx-auto mb-10 leading-relaxed">
            Skip the queues. Submit your graduation clearance online and track approvals across all departments from a single dashboard.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/student-register">
              <Button size="lg" className="bg-white text-blue-900 hover:bg-white/90 h-12 px-8 font-bold text-base w-full sm:w-auto">
                Start My Clearance
              </Button>
            </Link>
            <Link to="/student-login">
              <Button size="lg" variant="outline" className="border-white/40 text-white hover:bg-white/10 hover:text-white h-12 px-8 font-semibold text-base w-full sm:w-auto">
                I already have an account
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Feature cards */}
        <motion.div
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl w-full"
        >
          {features.map((f, i) => (
            <div key={i} className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-5 text-left hover:bg-white/15 transition-colors">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${f.color}`}>
                <f.icon className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-white text-sm mb-1">{f.title}</h3>
              <p className="text-blue-200 text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Footer */}
      <div className="text-center py-6 text-blue-300 text-xs border-t border-white/10">
        © 2026 Elizade University — ClearPath Clearance System. All rights reserved.
      </div>
    </div>
  );
}