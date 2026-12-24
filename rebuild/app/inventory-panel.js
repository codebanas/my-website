"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./command.module.css";

const attributes = [
  { id: "name", label: "Name" },
  { id: "email", label: "Email addresses" },
  { id: "status", label: "Status" },
  { id: "description", label: "Description" },
  { id: "company", label: "Company" },
  { id: "job", label: "Job title" },
  { id: "phone", label: "Phone numbers" },
];

const previewEntries = {
  name: [
    { name: "Jordan Vance", code: "A7K9M2" },
    { name: "Maya Lin", code: "B4Q8R1" },
    { name: "Devon Brooks", code: "C2X5N9" },
    { name: "Tessa Morales", code: "D6J3P7" },
    { name: "Noah Alvarez", code: "E9W1T4" },
    { name: "Avery Patel", code: "F2M7K9" },
    { name: "Elena Rostova", code: "G8N3Q4" },
    { name: "Marcus Chen", code: "H5P1R6" },
    { name: "Sophia Kim", code: "J9S4T2" },
    { name: "Lucas Grant", code: "K3V8W5" },
  ],
  email: [
    { name: "jordan.vance.primary.operations.regional.lead@very-long-enterprise-company-domain.example.com", code: "F3H8L6" },
    { name: "maya.lin@example.com", code: "G5M2K8" },
    { name: "devon.brooks@example.com", code: "H1R9V3" },
    { name: "tessa.morales@example.com", code: "J7N4C2" },
    { name: "noah.alvarez@example.com", code: "K8P6Y5" },
    { name: "avery.patel@example.com", code: "L4Q9Z1" },
    { name: "elena.rostova@example.com", code: "M7R2A8" },
    { name: "marcus.chen@example.com", code: "N1S5B4" },
    { name: "sophia.kim@example.com", code: "P6T8C3" },
    { name: "lucas.grant@example.com", code: "Q9U3D7" },
  ],
  status: [
    { name: "Active", code: "L2S9D4" },
    { name: "Pending", code: "M6F1G8" },
    { name: "Verified", code: "N4K7B3" },
    { name: "Paused", code: "P9T2W6" },
    { name: "Archived", code: "Q5X8Z1" },
  ],
  description: [
    { name: "Primary workspace contact responsible for reviewing incoming access requests, coordinating quarterly audits, and managing shared team environments.", code: "R3C6J9" },
    { name: "Billing point of contact", code: "S7D4H2" },
    { name: "Early access participant", code: "T1G9M5" },
    { name: "Mobile beta tester", code: "U8K3N7" },
    { name: "Design review lead", code: "V4L2P6" },
  ],
  company: [
    { name: "Northstar Labs", code: "W6M9Q3" },
    { name: "Harborline Studio", code: "X2N5R8" },
    { name: "Kestrel Systems", code: "Y9P1S4" },
    { name: "Meridian Works", code: "Z5Q7T2" },
    { name: "Summit Digital", code: "A3R8U6" },
  ],
  job: [
    { name: "Product Designer", code: "B8S4V1" },
    { name: "Frontend Engineer", code: "C5T9W7" },
    { name: "Operations Lead", code: "D1U6X3" },
    { name: "Account Manager", code: "E7V2Y9" },
    { name: "Brand Strategist", code: "F4W8Z5" },
  ],
  phone: [
    { name: "+1 (415) 555-0132", code: "G9X3A7" },
    { name: "+1 (212) 555-0184", code: "H6Y7B2" },
    { name: "+1 (646) 555-0197", code: "J2Z4C8" },
    { name: "+1 (310) 555-0148", code: "K5A9D1" },
    { name: "+1 (206) 555-0175", code: "L8B2E6" },
  ],
};

function Icon({ name }) {
  return <span className={styles.inventoryIcon} data-icon={name} aria-hidden="true" />;
}

export default function InventoryPanel({ onClose, selection, setSelection, removedIds }) {
  const [query, setQuery] = useState("");
  const [detailQuery, setDetailQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [criteria, setCriteria] = useState({});
  const [value, setValue] = useState("");
  const [copiedCode, setCopiedCode] = useState(null);
  const [expandedCode, setExpandedCode] = useState(null);
  const [overflowingCodes, setOverflowingCodes] = useState({});
  const [scrollState, setScrollState] = useState({ needed: false, progress: 0 });
  const detailTextRefs = useRef({});
  const dragRef = useRef(null);
  const copyTimerRef = useRef(null);
  const backRef = useRef(null);
  const searchRef = useRef(null);
  const detailSearchRef = useRef(null);
  const trashRef = useRef(null);
  const wasSelecting = useRef(false);
  const contentRef = useRef(null);
  const resultsRef = useRef(null);
  const rowRefs = useRef({});
  const restoreRow = useRef(null);
  const chosen = attributes.find(attribute => attribute.id === selected);
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedDetailQuery = detailQuery.trim().toLowerCase();
  const selecting = selection !== null;
  const visible = attributes.filter(attribute => !removedIds.includes(attribute.id) && (selecting || attribute.label.toLowerCase().includes(normalizedQuery)));
  const detailItems = chosen ? (previewEntries[chosen.id] ?? []).filter(entry => entry.name.toLowerCase().includes(normalizedDetailQuery) || entry.code.toLowerCase().includes(normalizedDetailQuery)) : [];
  const hasNoResults = chosen ? detailItems.length === 0 : visible.length === 0;
  const availableIds = attributes.filter(attribute => !removedIds.includes(attribute.id)).map(attribute => attribute.id);
  const allSelected = selecting && availableIds.length > 0 && (chosen ? detailItems.length > 0 && detailItems.every(entry => selection.includes(entry.code)) : availableIds.length > 0 && availableIds.every(id => selection.includes(id)));
  const values = selected ? criteria[selected] ?? [] : [];

  useEffect(() => {
    if (!chosen || selecting) return;
    const measureOverflow = () => {
      const next = {};
      for (const entry of detailItems) {
        if (expandedCode === entry.code) continue;
        const el = detailTextRefs.current[entry.code];
        if (el && el.scrollWidth > el.clientWidth + 1) next[entry.code] = true;
      }
      setOverflowingCodes(next);
    };
    measureOverflow();
    const observer = new ResizeObserver(measureOverflow);
    if (resultsRef.current) observer.observe(resultsRef.current);
    return () => observer.disconnect();
  }, [chosen?.id, detailQuery, selecting, expandedCode]);

  useEffect(() => {
    if (selected) {
      if (window.matchMedia("(pointer: fine)").matches) detailSearchRef.current?.focus({ preventScroll: true });
      else backRef.current?.focus({ preventScroll: true });
    } else if (restoreRow.current) {
      (rowRefs.current[restoreRow.current] || searchRef.current)?.focus({ preventScroll: true });
      restoreRow.current = null;
    } else if (window.matchMedia("(pointer: fine)").matches) {
      searchRef.current?.focus({ preventScroll: true });
    } else {
      (rowRefs.current[visible[0]?.id] || trashRef.current)?.focus({ preventScroll: true });
    }
  }, [selected]);

  useEffect(() => {
    if (wasSelecting.current && !selecting) trashRef.current?.focus({ preventScroll: true });
    wasSelecting.current = selecting;
  }, [selecting]);

  // Measure the natural result height independently of the scrolling viewport.
  // Explicit heights allow filtering and clearing to animate without guessing
  // row sizes, including when narrow screens wrap labels.
  useLayoutEffect(() => {
    const content = contentRef.current;
    const results = resultsRef.current;
    if (!content || !results) return;
    const measure = () => {
      content.style.setProperty("--inventory-results-height", `${results.offsetHeight}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(results);
    return () => observer.disconnect();
  }, [selected, visible.length, detailItems.length]);

  function toggleSelectionMode() {
    setQuery("");
    setSelection(selecting ? null : []);
  }

  function toggleSelectAll() {
    setQuery("");
    setDetailQuery("");
    if (chosen) {
      const codes = (previewEntries[chosen.id] ?? []).map(entry => entry.code);
      setSelection(allSelected ? [] : codes);
    } else {
      setSelection(allSelected ? [] : availableIds);
    }
  }

  function toggleAttribute(id) {
    setSelection(previous => previous === null ? null : previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
  }

  function clearSearch() {
    setQuery("");
    searchRef.current?.focus({ preventScroll: true });
  }

  function handleSearchKey(event) {
    if (event.key === "Enter" && event.currentTarget === searchRef.current) {
      event.preventDefault();
    }
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Delete" && query && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      clearSearch();
    }
  }

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const updateScroll = () => {
      const maxScroll = content.scrollHeight - content.clientHeight;
      setScrollState({
        needed: maxScroll > 1,
        progress: maxScroll > 1 ? Math.max(0, Math.min(1, content.scrollTop / maxScroll)) : 0,
      });
    };
    updateScroll();
    const raf = requestAnimationFrame(updateScroll);
    const timer = setTimeout(updateScroll, 280);
    content.addEventListener("scroll", updateScroll, { passive: true });
    const observer = new ResizeObserver(updateScroll);
    observer.observe(content);
    if (resultsRef.current) observer.observe(resultsRef.current);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      content.removeEventListener("scroll", updateScroll);
      observer.disconnect();
    };
  }, [selected, visible.length, detailItems.length, expandedCode]);

  function handleThumbPointerDown(event) {
    const content = contentRef.current;
    if (!content) return;
    event.preventDefault();
    const track = event.currentTarget.parentElement;
    const trackRect = track.getBoundingClientRect();
    const maxOffset = Math.max(1, trackRect.height - 32);
    const startY = event.clientY;
    const startTop = scrollState.progress * maxOffset;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startY, startTop, maxOffset };
  }

  function handleThumbPointerMove(event) {
    if (!dragRef.current || !contentRef.current) return;
    const { startY, startTop, maxOffset } = dragRef.current;
    const nextProgress = Math.max(0, Math.min(1, (startTop + (event.clientY - startY)) / maxOffset));
    const maxScroll = contentRef.current.scrollHeight - contentRef.current.clientHeight;
    contentRef.current.scrollTop = nextProgress * maxScroll;
  }

  function handleThumbPointerUp() {
    dragRef.current = null;
  }

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  function handleCopyCode(code) {
    setExpandedCode(null);
    navigator.clipboard?.writeText(code).catch(() => {});
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    setCopiedCode(code);
    copyTimerRef.current = setTimeout(() => {
      setCopiedCode(null);
      copyTimerRef.current = null;
    }, 1000);
  }

  function goBack() {
    restoreRow.current = selected;
    setSelected(null);
    setDetailQuery("");
    setExpandedCode(null);
    setSelection(null);
    setValue("");
  }

  function addCriterion() {
    const entry = value.trim();
    if (!entry || values.length >= 20 || values.some(item => item.toLowerCase() === entry.toLowerCase())) return;
    setCriteria(previous => ({ ...previous, [selected]: [...(previous[selected] ?? []), entry] }));
    setValue("");
  }

  function removeCriterion(entry) {
    setCriteria(previous => ({ ...previous, [selected]: (previous[selected] ?? []).filter(item => item !== entry) }));
  }

  return (
    <div className={styles.inventoryShell}>
    <div className={styles.inventorySideSpacer} aria-hidden="true" />
    <section id="inventory-panel" className={styles.inventoryPanel} role="region" aria-label={chosen ? `Inventory: ${chosen.label}` : "Inventory"}
      onKeyDown={event => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          if (selected) goBack();
          else if (selecting) setSelection(null);
          else onClose();
        }
      }}>
      <header className={styles.inventoryHeader} data-search="true" data-detail={Boolean(chosen)}>
        {chosen && (
          <button ref={backRef} className={`${styles.inventoryIconButton} ${styles.inventoryBackButton}`} type="button" aria-label="Back to inventory" onClick={goBack}>
            <span className={styles.inventoryBack}><Icon name="back" /></span>
          </button>
        )}
        {selecting ? (
          <div className={styles.inventorySelectionCount} role="status" aria-live="polite">{selection.length} Selected</div>
        ) : (
          <div className={styles.inventorySearch}>
            <Icon name="search" />
            <input
              ref={chosen ? detailSearchRef : searchRef}
              type="search"
              aria-label={chosen ? `Search ${chosen.label}` : "Search inventory"}
              placeholder={chosen ? `Search ${chosen.label.toLowerCase()}` : "Search inventory"}
              value={chosen ? detailQuery : query}
              autoComplete="off"
              onChange={event => chosen ? setDetailQuery(event.target.value) : setQuery(event.target.value)}
              onKeyDown={chosen ? (event => { if (event.key === "Enter") event.preventDefault(); }) : handleSearchKey}
            />
          </div>
        )}
        {chosen && !hasNoResults && (
          <div className={styles.inventoryHeaderActions}>
            {selecting && (
              <button className={styles.inventoryIconButton} type="button"
                aria-label={allSelected ? "Deselect all inventory items" : "Select all inventory items"}
                aria-pressed={allSelected} onClick={toggleSelectAll} disabled={chosen ? detailItems.length === 0 : availableIds.length === 0}>
                <Icon name={allSelected ? "select-all-filled" : "select-all"} />
              </button>
            )}
            <button ref={trashRef} className={styles.inventoryIconButton} type="button" aria-label={selecting ? "Cancel delete selection" : "Select inventory items to delete"}
              aria-pressed={selecting} onClick={toggleSelectionMode}>
              <Icon name="trash" />
            </button>
          </div>
        )}
      </header>
      {chosen ? (
        <div ref={contentRef} className={styles.inventoryContent}>
          <div ref={resultsRef} className={styles.inventoryResults}>
            <ul className={styles.inventoryRows} aria-label={chosen.label}>
              {detailItems.map(entry => {
                const isExpanded = expandedCode === entry.code;
                const isOverflowing = Boolean(overflowingCodes[entry.code]);
                return (
                <li key={entry.code}>
                  {selecting ? (
                    <label className={styles.inventoryRow}>
                      <input className={styles.inventoryCheckbox} type="checkbox" checked={selection.includes(entry.code)} onChange={() => toggleAttribute(entry.code)} />
                      <Icon name={chosen.id} />
                      <span className={styles.inventoryRowLabel}>{entry.name}</span>
                      <span className={styles.inventoryCode}>{entry.code}</span>
                    </label>
                  ) : (
                    <div
                      className={styles.inventoryRow}
                      data-copy-row="true"
                      data-expanded={isExpanded || undefined}
                      onClick={() => { if (isExpanded) return; setExpandedCode(null); }}
                    >
                      <Icon name={chosen.id} />
                      <div className={styles.inventoryDetailTextGroup}>
                        <span
                          ref={element => { detailTextRefs.current[entry.code] = element; }}
                          className={isExpanded ? styles.inventoryRowLabelExpanded : styles.inventoryRowLabelTruncated}
                        >
                          {entry.name}
                        </span>
                        {isOverflowing && !isExpanded && (
                          <button
                            className={styles.inventoryReadMore}
                            type="button"
                            aria-label={`Read more for ${entry.code}`}
                            onClick={event => {
                              event.stopPropagation();
                              setExpandedCode(entry.code);
                            }}
                          >
                            <span aria-hidden="true" />
                            <span aria-hidden="true" />
                            <span aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <button
                        className={styles.inventoryCodeGroup}
                        type="button"
                        data-copied={copiedCode === entry.code || undefined}
                        onClick={event => {
                          event.stopPropagation();
                          handleCopyCode(entry.code);
                        }}
                        aria-label={copiedCode === entry.code ? `${entry.name}, code copied` : `Copy code ${entry.code} for ${entry.name}`}
                      >
                        <span className={styles.inventoryCode}>{copiedCode === entry.code ? "Copied" : entry.code}</span>
                        <Icon name={copiedCode === entry.code ? "check" : "copy"} />
                      </button>
                    </div>
                  )}
                </li>
                );
              })}
            </ul>
            {detailItems.length === 0 && (
              <div className={styles.inventoryEmpty} role="status">
                <p>We couldn’t find anything in your inventory matching that search.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div ref={contentRef} className={styles.inventoryContent}>
          <div ref={resultsRef} className={styles.inventoryResults}>
            <ul className={styles.inventoryRows} aria-label="User attributes">
              {visible.map(attribute => {
                const count = (criteria[attribute.id] ?? []).length || (previewEntries[attribute.id] ?? []).length;
                return <li key={attribute.id}>
                  {selecting ? (
                    <label className={styles.inventoryRow}>
                      <input className={styles.inventoryCheckbox} type="checkbox" checked={selection.includes(attribute.id)} onChange={() => toggleAttribute(attribute.id)} />
                      <Icon name={attribute.id} />
                      <span className={styles.inventoryRowLabel}>{attribute.label}</span>
                      {count > 0 && <span className={styles.inventoryCount} aria-hidden="true">{count}</span>}
                    </label>
                  ) : <button ref={element => { rowRefs.current[attribute.id] = element; }} className={styles.inventoryRow}
                    type="button" onClick={() => { setValue(""); setSelected(attribute.id); }}
                    aria-label={count ? `${attribute.label}, ${count} selected` : attribute.label}>
                    <Icon name={attribute.id} />
                    <span className={styles.inventoryRowLabel}>{attribute.label}</span>
                    {count > 0 && <span className={styles.inventoryCount} aria-hidden="true">{count}</span>}
                    <Icon name="chevron" />
                  </button>}
                </li>;
              })}
            </ul>
            {visible.length === 0 && (
              <div className={styles.inventoryEmpty} role="status">
                <p>{removedIds.length === attributes.length ? "No inventory items." : "We couldn’t find anything in your inventory matching that search."}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
    <div className={styles.inventorySideTrack} aria-hidden="true">
      {scrollState.needed && (
        <div
          className={styles.inventoryExternalThumb}
          style={{ top: `calc(${scrollState.progress} * (100% - 32px))` }}
          onPointerDown={handleThumbPointerDown}
          onPointerMove={handleThumbPointerMove}
          onPointerUp={handleThumbPointerUp}
          onPointerCancel={handleThumbPointerUp}
        />
      )}
    </div>
    </div>
  );
}
