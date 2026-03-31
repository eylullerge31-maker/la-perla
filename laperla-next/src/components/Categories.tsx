"use client";

import Link from "next/link";
import { ProductCategory } from "@/lib/products";

const categories: { id: ProductCategory | "all"; label: string; gradient: string }[] = [
  { id: "esarp", label: "Eşarp", gradient: "linear-gradient(135deg,#E09C9B,#F5E0E0)" },
  { id: "canta", label: "Çanta", gradient: "linear-gradient(135deg,#C47878,#E09C9B)" },
  { id: "taki", label: "Takı", gradient: "linear-gradient(135deg,#C9A84C,#E2C97E)" },
  { id: "aksesuar", label: "Aksesuar", gradient: "linear-gradient(135deg,#A85A5A,#C47878)" },
  { id: "all", label: "Tümü", gradient: "linear-gradient(135deg,#7A3A3A,#A85A5A)" },
];

interface CategoriesProps {
  onFilter: (cat: ProductCategory | "all") => void;
}

export default function Categories({ onFilter }: CategoriesProps) {
  return (
    <section className="cats-sec" id="kategoriler">
      <h2 className="sec-title">Kategoriler</h2>
      <div className="cats-grid">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href="#urunler"
            className="cat"
            onClick={(e) => { e.preventDefault(); onFilter(cat.id); }}
          >
            <div className="cat-img" style={{ background: cat.gradient }} />
            <span>{cat.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
