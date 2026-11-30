"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function SellerChart({ data }: { data: { name: string; views: number; visits: number }[] }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-muted">Stats appear once a listing is live.</p>;
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e6e3de" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6b6b73" }} tickLine={false} axisLine={false} interval={0} angle={-18} dy={8} height={44} />
          <YAxis yAxisId="v" tick={{ fontSize: 11, fill: "#6b6b73" }} tickLine={false} axisLine={false} />
          <YAxis yAxisId="r" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: "#6b6b73" }} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: "#f6f3ee" }} contentStyle={{ borderRadius: 12, border: "1px solid #e6e3de", fontSize: 12 }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar yAxisId="v" dataKey="views" name="Views" fill="#0e0e10" radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar yAxisId="r" dataKey="visits" name="Visit requests" fill="#c2562f" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
