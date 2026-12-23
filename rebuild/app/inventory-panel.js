"use client";

import { useEffect, useRef, useState } from "react";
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

export default function InventoryPanel({ onClose }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [criteria, setCriteria] = useState({});
  const [value, setValue] = useState("");
  const closeRef = useRef(null);
  const backRef = useRef(null);
  const searchRef = useRef(null);
  const rowRefs = useRef({});
  const restoreRow = useRef(null);
  const chosen = attributes.find(attribute => attribute.id === selected);
  const normalizedQuery = query.trim().toLowerCase();
  const visible = attributes.filter(attribute => attribute.label.toLowerCase().includes(normalizedQuery));
  const values = selected ? criteria[selected] ?? [] : [];

  useEffect(() => {
    if (selected) backRef.current?.focus({ preventScroll: true });
    else if (restoreRow.current) {
      (rowRefs.current[restoreRow.current] || searchRef.current)?.focus({ preventScroll: true });
      restoreRow.current = null;
    } else closeRef.current?.focus({ preventScroll: true });
  }, [selected]);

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
    <section id="inventory-panel" className={styles.inventoryPanel} role="region" aria-labelledby="inventory-heading"
      onKeyDown={event => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          if (selected) goBack();
          else onClose();
        }
      }}>
      <header className={styles.inventoryHeader}>
        {chosen && (
          <button ref={backRef} className={styles.inventoryIconButton} type="button" aria-label="Back to filters" onClick={goBack}>
            <span className={styles.inventoryBack}><Icon name="chevron" /></span>
          </button>
        )}
        <h2 id="inventory-heading">{chosen ? chosen.label : "Filters"}</h2>
        <button ref={closeRef} className={styles.inventoryIconButton} type="button" aria-label="Close Inventory" onClick={onClose}>
          <Icon name="close" />
        </button>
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
        <div className={styles.inventoryContent}>
          <div className={styles.inventorySearch}>
            <input ref={searchRef} type="search" aria-label="Search attributes" placeholder="Search attributes..."
              value={query} autoComplete="off" onChange={event => setQuery(event.target.value)}
              onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }} />
            {query ? <button className={styles.inventoryIconButton} type="button" aria-label="Clear attribute search"
              onClick={() => { setQuery(""); searchRef.current?.focus(); }}><Icon name="close" /></button> : <Icon name="search" />}
          </div>
          <div className={styles.inventorySectionLabel}>User attributes</div>
          <ul className={styles.inventoryRows} aria-label="User attributes">
            {visible.map(attribute => {
              const count = (criteria[attribute.id] ?? []).length;
              return <li key={attribute.id}>
                <button ref={element => { rowRefs.current[attribute.id] = element; }} className={styles.inventoryRow}
                  type="button" onClick={() => { setValue(""); setSelected(attribute.id); }}
                  aria-label={count ? `${attribute.label}, ${count} selected` : attribute.label}>
                  <Icon name={attribute.id} />
                  <span className={styles.inventoryRowLabel}>{attribute.label}</span>
                  {count > 0 && <span className={styles.inventoryCount} aria-hidden="true">{count}</span>}
                  <Icon name="chevron" />
                </button>
              </li>;
            })}
          </ul>
          {visible.length === 0 && <p className={styles.inventoryNote} role="status">No matching attributes.</p>}
        </div>
      )}
    </section>
  );
}
