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

function Icon({ name }) {
  return <span className={styles.inventoryIcon} data-icon={name} aria-hidden="true" />;
}

export default function InventoryPanel({ onClose, selection, setSelection, removedIds }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [criteria, setCriteria] = useState({});
  const [value, setValue] = useState("");
  const backRef = useRef(null);
  const searchRef = useRef(null);
  const trashRef = useRef(null);
  const wasSelecting = useRef(false);
  const contentRef = useRef(null);
  const resultsRef = useRef(null);
  const rowRefs = useRef({});
  const restoreRow = useRef(null);
  const chosen = attributes.find(attribute => attribute.id === selected);
  const normalizedQuery = query.trim().toLowerCase();
  const selecting = selection !== null;
  const visible = attributes.filter(attribute => !removedIds.includes(attribute.id) && (selecting || attribute.label.toLowerCase().includes(normalizedQuery)));
  const availableIds = attributes.filter(attribute => !removedIds.includes(attribute.id)).map(attribute => attribute.id);
  const allSelected = selecting && availableIds.length > 0 && availableIds.every(id => selection.includes(id));
  const values = selected ? criteria[selected] ?? [] : [];

  useEffect(() => {
    if (selected) backRef.current?.focus({ preventScroll: true });
    else if (restoreRow.current) {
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
  }, [selected, visible.length]);

  function toggleSelectionMode() {
    setQuery("");
    setSelection(selecting ? null : []);
  }

  function toggleSelectAll() {
    setQuery("");
    setSelection(allSelected ? [] : availableIds);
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

  function goBack() {
    restoreRow.current = selected;
    setSelected(null);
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
      <header className={styles.inventoryHeader} data-search={!chosen}>
        {chosen && (
          <button ref={backRef} className={styles.inventoryIconButton} type="button" aria-label="Back to inventory" onClick={goBack}>
            <span className={styles.inventoryBack}><Icon name="chevron" /></span>
          </button>
        )}
        {chosen ? <h2>{chosen.label}</h2> : (
          <>
            {selecting ? (
              <div className={styles.inventorySelectionCount} role="status" aria-live="polite">{selection.length} Selected</div>
            ) : (
              <div className={styles.inventorySearch}>
                <Icon name="search" />
                <input ref={searchRef} type="search" aria-label="Search inventory" placeholder="Search inventory"
                  value={query} autoComplete="off" onChange={event => setQuery(event.target.value)}
                  onKeyDown={handleSearchKey} />
              </div>
            )}
            <div className={styles.inventoryHeaderActions}>
              {selecting && (
                <button className={styles.inventoryIconButton} type="button"
                  aria-label={allSelected ? "Deselect all inventory items" : "Select all inventory items"}
                  aria-pressed={allSelected} onClick={toggleSelectAll} disabled={availableIds.length === 0}>
                  <Icon name={allSelected ? "select-all-filled" : "select-all"} />
                </button>
              )}
              <button ref={trashRef} className={styles.inventoryIconButton} type="button" aria-label={selecting ? "Cancel delete selection" : "Select inventory items to delete"}
                aria-pressed={selecting} onClick={toggleSelectionMode}>
                <Icon name="trash" />
              </button>
            </div>
          </>
        )}
      </header>
      {chosen ? (
        <div className={styles.inventoryDetail}>
          <label className={styles.inventorySectionLabel} htmlFor="inventory-filter-value">Add a filter value</label>
          <div className={styles.inventoryValueRow}>
            <input id="inventory-filter-value" className={styles.inventoryValueInput} value={value}
              autoComplete="off" maxLength={160} placeholder={chosen.label} onChange={event => setValue(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  addCriterion();
                }
              }} />
            <button className={styles.inventoryAddButton} type="button" onClick={addCriterion}
              disabled={!value.trim() || values.length >= 20 || values.some(item => item.toLowerCase() === value.trim().toLowerCase())}>Add</button>
          </div>
          {values.length > 0 && (
            <ul className={styles.inventoryCriteria} aria-label="Selected filter values">
              {values.map(entry => <li key={entry}>
                <span>{entry}</span>
                <button className={styles.inventoryIconButton} type="button" aria-label={`Remove ${entry}`} onClick={() => removeCriterion(entry)}>
                  <Icon name="close" />
                </button>
              </li>)}
            </ul>
          )}
          <p className={styles.inventoryNote}>Inventory data isn’t connected yet. Filter values stay in this panel until you close it.</p>
        </div>
      ) : (
        <div ref={contentRef} className={styles.inventoryContent}>
          <div ref={resultsRef} className={styles.inventoryResults}>
            <ul className={styles.inventoryRows} aria-label="User attributes">
              {visible.map(attribute => {
                const count = (criteria[attribute.id] ?? []).length;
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
                <span className={styles.inventoryEmptyArt} aria-hidden="true" />
                <p>{removedIds.length === attributes.length ? "No inventory items." : "We couldn’t find anything in your inventory matching that search."}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
