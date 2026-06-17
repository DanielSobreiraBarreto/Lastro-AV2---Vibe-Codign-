/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';

interface CircularProgressProps {
  score: number;
  color: string;
  label: string;
}

export default function CircularProgress({ score, color, label }: CircularProgressProps) {
  // SVG setup for circular donut
  const radius = 80;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  
  // Progress stroke offset calculation
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-[#12161a] border border-[#23272d] rounded-xl relative overflow-hidden group">
      {/* Decorative scanning line grid */}
      <div className="absolute inset-0 opacity-[0.03] bg-linear-to-b from-transparent via-[#e0a44c] to-transparent bg-[size:100%_4px] pointer-events-none"></div>
      
      <div className="relative w-48 h-48 flex items-center justify-center">
        {/* Background Track Circle */}
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
          <circle
            cx="100"
            cy="100"
            r={radius}
            className="stroke-[#1b2026]"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          
          {/* Active Progress Circle */}
          <motion.circle
            cx="100"
            cy="100"
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            strokeLinecap="round"
          />
        </svg>

        {/* Core Percentage Number Display */}
        <div className="absolute text-center">
          <motion.div 
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="text-5xl font-mono font-bold tracking-tight"
            style={{ color }}
          >
            {score}
          </motion.div>
          <div className="text-[10px] font-mono tracking-wider text-gray-400 mt-1 uppercase">
            Grau de Lastro
          </div>
        </div>
      </div>

      <div className="mt-4 text-center">
        <span 
          className="text-xs font-mono px-3 py-1 rounded-full border tracking-wide uppercase font-bold"
          style={{ 
            color, 
            borderColor: `${color}40`, 
            backgroundColor: `${color}10` 
          }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
