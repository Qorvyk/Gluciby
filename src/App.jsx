import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";

// Base simplifiée d'indices glycémiques (par mots-clés)
const glycemicIndexKeywords = [
  { keyword: "pain blanc", value: 70 },
  { keyword: "pâtes crues", value: 45 },
  { keyword: "al dente", value: 50 },
  { keyword: "bien cuites", value: 65 },
  { keyword: "riz basmati", value: 55 },
  { keyword: "riz blanc", value: 73 },
  { keyword: "pomme", value: 38 },
  { keyword: "banane", value: 60 },
];

export default function App() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [grams, setGrams] = useState(100);
  const [carbs, setCarbs] = useState(null);
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState(null);

  const searchFood = async () => {
    if (!query) return;
    try {
      const res = await fetch(
        `https://fr.openfoodfacts.org/cgi/search.pl?search_terms=${query}&search_simple=1&action=process&json=1&page_size=5&lc=fr`
      );
      const data = await res.json();
      if (data.products && data.products.length > 0) {
        setResults(data.products);
      } else {
        setResults([]);
        setToast("Aucun aliment trouvé ❌");
        setTimeout(() => setToast(null), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const calculateCarbs = (product) => {
    if (!product.nutriments || !product.nutriments.carbohydrates_100g) {
      setCarbs("Données non disponibles");
      return;
    }
    const carbPer100g = product.nutriments.carbohydrates_100g;
    const total = (carbPer100g * grams) / 100;
    setCarbs(`${total.toFixed(1)} g de glucides`);
    setHistory([...history, { name: product.product_name, carbs: total.toFixed(1) }]);
  };

  const toggleCompare = (product) => {
    if (selected.find((p) => p.code === product.code)) {
      setSelected(selected.filter((p) => p.code !== product.code));
    } else if (selected.length < 2) {
      setSelected([...selected, product]);
    }
  };

  const resetAll = () => {
    setQuery("");
    setResults([]);
    setSelected([]);
    setCarbs(null);
    setHistory([]);
    setToast("Données réinitialisées ✅");
    setTimeout(() => setToast(null), 3000);
  };

  const comparisonData = selected.map((p) => ({
    name: p.product_name || "Sans nom",
    Glucides: p.nutriments?.carbohydrates_100g || 0,
    Protéines: p.nutriments?.proteins_100g || 0,
    Lipides: p.nutriments?.fat_100g || 0,
  }));

  const glycemicData = history.map((h) => {
    let value = 0;
    for (const { keyword, value: ig } of glycemicIndexKeywords) {
      if (h.name && h.name.toLowerCase().includes(keyword)) {
        value = ig;
        break;
      }
    }
    return { name: h.name, IG: value };
  });

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Main content */}
      <div className="flex-1 flex flex-col items-center p-6">
        <h1 className="text-3xl font-bold mb-6">GlucyCalc 🍏</h1>

        <div className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Rechercher un aliment..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="p-2 rounded border w-64"
          />
          <button
            onClick={searchFood}
            className="bg-blue-500 text-white px-4 py-2 rounded shadow"
          >
            Rechercher
          </button>
          <button
            onClick={resetAll}
            className="bg-gray-400 text-white px-4 py-2 rounded shadow"
          >
            Reset
          </button>
        </div>

        <input
          type="number"
          value={grams}
          onChange={(e) => setGrams(e.target.value)}
          className="p-2 rounded border w-32 mb-6"
        />
        <span className="mb-4">grammes</span>

        {results.length > 0 && (
          <div className="grid gap-4 mb-6">
            {results.map((p, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-white p-4 rounded shadow flex flex-col items-start"
              >
                <span className="font-semibold">{p.product_name || "Sans nom"}</span>
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => calculateCarbs(p)}
                    className="bg-green-500 text-white px-3 py-1 rounded"
                  >
                    Calculer
                  </button>
                  <button
                    onClick={() => toggleCompare(p)}
                    className={`px-3 py-1 rounded ${selected.find((s) => s.code === p.code) ? "bg-orange-500 text-white" : "bg-gray-200"}`}
                  >
                    {selected.find((s) => s.code === p.code) ? "Retirer" : "Comparer"}
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {carbs && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mt-6 text-xl font-bold text-green-700"
          >
            {carbs}
          </motion.div>
        )}

        {history.length > 0 && (
          <div className="mt-8 w-full max-w-md">
            <h2 className="text-lg font-bold mb-2">Historique du jour 📝</h2>
            <ul className="bg-white rounded shadow p-4">
              {history.map((h, idx) => (
                <li key={idx} className="flex justify-between border-b py-1">
                  <span>{h.name}</span>
                  <span>{h.carbs} g</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {selected.length === 2 && (
          <div className="mt-10 w-full max-w-2xl bg-white p-6 rounded shadow">
            <h2 className="text-lg font-bold mb-4">Comparaison Nutritionnelle 📊</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={comparisonData}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="Glucides" fill="#4ade80" />
                <Bar dataKey="Protéines" fill="#60a5fa" />
                <Bar dataKey="Lipides" fill="#f87171" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <footer className="mt-12 text-xs text-gray-400 text-center">
          © Nazim B 2025 — Données issues de OpenFoodFacts (indicatives).
        </footer>
      </div>

      {/* Sidebar glycemic index */}
      <div className="w-80 bg-white border-l p-4 overflow-y-auto shadow-lg">
        <h2 className="text-lg font-bold mb-4">Indices Glycémiques 📈</h2>
        {glycemicData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart layout="vertical" data={glycemicData}>
              <XAxis type="number" />
              <YAxis type="category" dataKey="name" width={100} />
              <Tooltip />
              <Bar dataKey="IG" fill="#facc15" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-sm text-gray-500">Ajoutez des aliments pour voir leurs IG.</p>
        )}
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            transition={{ duration: 0.3 }}
            className={`fixed top-6 right-6 px-4 py-2 rounded shadow-lg text-white ${
              toast.includes("❌") ? "bg-red-500" : "bg-green-600"
            }`}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
