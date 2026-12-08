"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronRight,
  Eye,
  FolderOpen,
  LifeBuoy,
  RefreshCw,
  Search,
  Tag,
  ThumbsUp,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { RichMarkdown } from "@/components/ui/rich-markdown";

export interface PublicFaqArticle {
  id: string;
  slug: string;
  category: string;
  title: string;
  summary?: string | null;
  contentMarkdown: string;
  tagsJson: string[] | unknown;
  viewCount: number;
  helpfulCount: number;
  updatedAt?: string;
}

function normalizeTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

export function PublicFaqBrowser() {
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [articles, setArticles] = useState<PublicFaqArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  // Phím tắt "/" nhảy nhanh vào ô tìm kiếm FAQ (Rule R14.2)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        const res = await fetch(`/api/portal/faq?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Không thể tải danh sách bài viết hướng dẫn");
          setArticles([]);
        } else {
          setArticles(Array.isArray(data.articles) ? data.articles : []);
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError" && active) {
          setError("Lỗi kết nối mạng khi tra cứu kho tri thức FAQ");
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of articles) {
      counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [articles]);

  const visibleArticles = useMemo(() => {
    if (activeCategory === "ALL") return articles;
    return articles.filter((a) => a.category === activeCategory);
  }, [articles, activeCategory]);

  const selectedArticle = useMemo(
    () => visibleArticles.find((a) => a.slug === selectedSlug) ?? visibleArticles[0] ?? null,
    [visibleArticles, selectedSlug]
  );

  return (
    <div className="space-y-6">
      {/* Instant Search Bar */}
      <div className="p-4 sm:p-5 rounded-2xl border border-line bg-surface shadow-sm space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            ref={searchInputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm hướng dẫn nhanh (hỗ trợ tiếng Việt không dấu: VD 'barrier', 'camera', 'bien so')..."
            className="pl-10 pr-16 h-11 bg-surface-2 border-line text-sm"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted hover:text-foreground cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-muted bg-surface border border-line rounded absolute right-3 top-1/2 -translate-y-1/2">
              /
            </kbd>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveCategory("ALL")}
            className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeCategory === "ALL"
                ? "bg-[#251C53] text-white border-[#251C53]"
                : "bg-surface-2 text-foreground border-line hover:border-[#251C53]"
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Tất cả ({articles.length})</span>
          </button>
          {categories.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeCategory === cat
                  ? "bg-[#D94814] text-white border-[#D94814]"
                  : "bg-surface-2 text-foreground border-line hover:border-[#D94814]"
              }`}
            >
              <span>{cat}</span>
              <span className="opacity-80 tabular-nums">({count})</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center space-y-2">
          <RefreshCw className="w-6 h-6 text-[#D94814] animate-spin mx-auto" />
          <p className="text-xs text-muted">Đang tìm kiếm bài viết hướng dẫn...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl border border-red-500/35 bg-red-500/10 text-center text-xs font-semibold text-red-700 dark:text-red-300">
          {error}
        </div>
      ) : visibleArticles.length === 0 ? (
        <div className="p-10 rounded-2xl border border-line bg-surface text-center space-y-3">
          <BookOpen className="w-8 h-8 text-muted mx-auto" />
          <p className="text-sm font-bold text-foreground">Chưa tìm thấy bài hướng dẫn phù hợp</p>
          <p className="text-xs text-muted">
            Bạn có thể gửi yêu cầu trực tiếp để đội ngũ kỹ thuật KZTEK hỗ trợ ngay.
          </p>
          <Link
            href="/portal"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D94814] hover:bg-[#b83b0f] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <LifeBuoy className="w-4 h-4" />
            <span>Gửi phiếu hỗ trợ kỹ thuật</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Danh mục bài viết */}
          <div className="lg:col-span-5 space-y-2.5">
            {visibleArticles.map((art) => {
              const isSelected = selectedArticle?.slug === art.slug;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setSelectedSlug(art.slug)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                    isSelected
                      ? "border-[#D94814] bg-[#D94814]/5 ring-1 ring-[#D94814]/30"
                      : "border-line bg-surface hover:border-[#251C53]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-surface-2 border border-line text-[10px] font-bold text-muted">
                      {art.category}
                    </span>
                    <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? "text-[#D94814]" : "text-muted"}`} />
                  </div>
                  <h3 className="text-sm font-bold text-foreground leading-snug">{art.title}</h3>
                  {art.summary && <p className="text-xs text-muted line-clamp-2">{art.summary}</p>}
                </button>
              );
            })}
          </div>

          {selectedArticle && (
            <article className="lg:col-span-7 p-5 sm:p-6 rounded-2xl border border-line bg-surface shadow-sm space-y-4">
              <div className="border-b border-line/60 pb-4 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-muted">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#251C53] text-white text-[11px] font-bold">
                    {selectedArticle.category}
                  </span>
                  <div className="inline-flex items-center gap-3 tabular-nums">
                    <span className="inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" />{selectedArticle.viewCount}</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400"><ThumbsUp className="w-3.5 h-3.5" />{selectedArticle.helpfulCount}</span>
                  </div>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-foreground">{selectedArticle.title}</h2>
                {normalizeTags(selectedArticle.tagsJson).length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {normalizeTags(selectedArticle.tagsJson).map((tag) => (
                      <span key={tag} className="px-2 py-0.5 rounded-md bg-surface-2 border border-line text-[11px] text-muted inline-flex items-center gap-1">
                        <Tag className="w-3 h-3" /><span>{tag}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-sm text-foreground leading-relaxed break-words">
                <RichMarkdown content={selectedArticle.contentMarkdown} />
              </div>
              <div className="pt-4 border-t border-line/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-muted">Sự cố vẫn chưa được khắc phục?</span>
                <Link href="/portal" className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D94814] hover:bg-[#b83b0f] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
                  <LifeBuoy className="w-3.5 h-3.5" /><span>Gửi yêu cầu kỹ thuật ngay</span>
                </Link>
              </div>
            </article>
          )}
        </div>
      )}
    </div>
  );
}
