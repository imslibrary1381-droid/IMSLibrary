"use client";

import { Info, Globe, Calendar } from "lucide-react";

export default function ChannelAboutPage() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
      {/* Description Field */}
      <div className="md:col-span-2 bg-white border border-gray-100 rounded-2xl p-6 shadow-xs">
        <h3 className="text-base font-extrabold text-gray-900 mb-3">Description</h3>
        <p className="text-sm text-gray-600 leading-relaxed font-medium">
          Welcome to the repository profile portal hub space. This archive houses open-source document structures, framework data collections, and books. All uploaded data streams remain free to inspect, query, or map against personal research setups.
        </p>
      </div>

      {/* Analytics Statistics Panel Sidebar */}
      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="text-base font-extrabold text-gray-900 pb-2 border-b">Stats</h3>
        <div className="flex items-center gap-3 text-sm font-semibold text-gray-600">
          <Calendar size={16} className="text-gray-400" />
          <span>Joined July 2026</span>
        </div>
        <div className="flex items-center gap-3 text-sm font-semibold text-gray-600">
          <Globe size={16} className="text-gray-400" />
          <span>142,520 Total Reads</span>
        </div>
      </div>
    </div>
  );
}