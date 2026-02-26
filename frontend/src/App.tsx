import { useMemo, useState } from "react";
import {
  ALIGNMENTS,
  ARMOR_TYPES,
  CHALLENGE_RATINGS,
  DEFAULT_MONSTER,
  MONSTER_TYPES,
  SIZES,
  TEMPLATES,
} from "./data/monsterData";
import type { DynamicEntry, DynamicSection, Monster } from "./types/monster";

const STORAGE_KEY = "dndMonsters";

type SavedMonsters = Record<string, Monster>;

function createId(): string {
  return `${Date.now()}-${Math.round(Math.random() * 1_000_000)}`;
}

function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

function formatModifier(score: number): string {
  const modifier = getAbilityModifier(score);
  return modifier >= 0 ? `+${modifier}` : `${modifier}`;
}

function getSavedMonsters(): SavedMonsters {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return {};
  }
  try {
    return JSON.parse(raw) as SavedMonsters;
  } catch {
    return {};
  }
}

function saveMonsters(monsters: SavedMonsters): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(monsters));
}

function normalizeTemplate(template: Monster): Monster {
  return {
    ...DEFAULT_MONSTER,
    ...template,
    traits: template.traits ?? [],
    actions: template.actions ?? [],
    bonusActions: template.bonusActions ?? [],
    reactions: template.reactions ?? [],
  };
}

function App() {
  const [monster, setMonster] = useState<Monster>(DEFAULT_MONSTER);
  const [saveName, setSaveName] = useState("");
  const [savedNameToLoad, setSavedNameToLoad] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [message, setMessage] = useState("");

  const crMeta = useMemo(
    () =>
      CHALLENGE_RATINGS.find((item) => item.cr === monster.cr) ??
      CHALLENGE_RATINGS[0],
    [monster.cr],
  );

  const savedMonsters = getSavedMonsters();
  const savedNames = Object.keys(savedMonsters);

  const speedParts = [
    monster.walkSpeed > 0 ? `${monster.walkSpeed} ft.` : "",
    monster.flySpeed > 0 ? `fly ${monster.flySpeed} ft.` : "",
    monster.swimSpeed > 0 ? `swim ${monster.swimSpeed} ft.` : "",
    monster.climbSpeed > 0 ? `climb ${monster.climbSpeed} ft.` : "",
    monster.burrowSpeed > 0 ? `burrow ${monster.burrowSpeed} ft.` : "",
  ].filter(Boolean);

  const updateMonster = <K extends keyof Monster>(
    key: K,
    value: Monster[K],
  ) => {
    setMonster((current) => ({ ...current, [key]: value }));
  };

  const addDynamicEntry = (section: DynamicSection) => {
    setMonster((current) => ({
      ...current,
      [section]: [
        ...current[section],
        { id: createId(), name: "", description: "" },
      ],
    }));
  };

  const removeDynamicEntry = (section: DynamicSection, id: string) => {
    setMonster((current) => ({
      ...current,
      [section]: current[section].filter((entry) => entry.id !== id),
    }));
  };

  const updateDynamicEntry = (
    section: DynamicSection,
    id: string,
    key: "name" | "description",
    value: string,
  ) => {
    setMonster((current) => ({
      ...current,
      [section]: current[section].map((entry) =>
        entry.id === id ? { ...entry, [key]: value } : entry,
      ),
    }));
  };

  const applyChallengeRating = (cr: string) => {
    const rating = CHALLENGE_RATINGS.find((item) => item.cr === cr);
    if (!rating) {
      return;
    }
    setMonster((current) => ({
      ...current,
      cr,
      profBonus: rating.proficiency,
    }));
  };

  const applyTemplate = () => {
    const template = TEMPLATES.find((item) => item.name === selectedTemplate);
    if (!template) {
      return;
    }
    const withIds = {
      ...normalizeTemplate(template),
      traits: (template.traits ?? []).map((entry) => ({
        ...entry,
        id: createId(),
      })),
      actions: (template.actions ?? []).map((entry) => ({
        ...entry,
        id: createId(),
      })),
      bonusActions: (template.bonusActions ?? []).map((entry) => ({
        ...entry,
        id: createId(),
      })),
      reactions: (template.reactions ?? []).map((entry) => ({
        ...entry,
        id: createId(),
      })),
    };
    setMonster(withIds);
    setMessage(`Loaded template: ${template.name}`);
  };

  const handleSave = () => {
    const key = saveName.trim() || monster.name.trim();
    if (!key) {
      setMessage("Provide a name before saving.");
      return;
    }
    const monsters = getSavedMonsters();
    monsters[key] = monster;
    saveMonsters(monsters);
    setSaveName(key);
    setMessage(`Saved monster: ${key}`);
  };

  const handleLoad = () => {
    if (!savedNameToLoad) {
      setMessage("Select a saved monster to load.");
      return;
    }
    const loaded = getSavedMonsters()[savedNameToLoad];
    if (!loaded) {
      setMessage("Saved monster not found.");
      return;
    }
    setMonster(normalizeTemplate(loaded));
    setMessage(`Loaded monster: ${savedNameToLoad}`);
  };

  const handleDeleteSaved = () => {
    if (!savedNameToLoad) {
      setMessage("Select a saved monster to delete.");
      return;
    }
    const monsters = getSavedMonsters();
    delete monsters[savedNameToLoad];
    saveMonsters(monsters);
    setSavedNameToLoad("");
    setMessage(`Deleted saved monster: ${savedNameToLoad}`);
  };

  const handleExport = () => {
    const payload = {
      ...monster,
      exportedAt: new Date().toISOString(),
      version: "2.0-react",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = `${monster.name || "monster"}.json`;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  };

  const renderDynamicSection = (section: DynamicSection, label: string) => (
    <section className="card">
      <div className="card-header">
        <h3>{label}</h3>
        <button onClick={() => addDynamicEntry(section)} type="button">
          Add
        </button>
      </div>
      <div className="stack">
        {monster[section].map((entry: DynamicEntry) => (
          <div className="dynamic-row" key={entry.id}>
            <input
              onChange={(event) =>
                updateDynamicEntry(
                  section,
                  entry.id,
                  "name",
                  event.target.value,
                )
              }
              placeholder={`${label} name`}
              type="text"
              value={entry.name}
            />
            <textarea
              onChange={(event) =>
                updateDynamicEntry(
                  section,
                  entry.id,
                  "description",
                  event.target.value,
                )
              }
              placeholder="Description"
              rows={2}
              value={entry.description}
            />
            <button
              className="danger"
              onClick={() => removeDynamicEntry(section, entry.id)}
              type="button"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <main className="layout">
      <section className="builder">
        <h1>Monster Maker</h1>
        <p className="muted">
          React frontend aligned with the shared WebHatchery workflow.
        </p>

        <section className="card">
          <h3>Workflow</h3>
          <div className="inline-grid">
            <select
              onChange={(event) => setSelectedTemplate(event.target.value)}
              value={selectedTemplate}
            >
              <option value="">Select template</option>
              {TEMPLATES.map((template) => (
                <option key={template.name} value={template.name}>
                  {template.name}
                </option>
              ))}
            </select>
            <button onClick={applyTemplate} type="button">
              Load Template
            </button>
          </div>
          <div className="inline-grid">
            <input
              onChange={(event) => setSaveName(event.target.value)}
              placeholder="Save name"
              type="text"
              value={saveName}
            />
            <button onClick={handleSave} type="button">
              Save Monster
            </button>
          </div>
          <div className="inline-grid">
            <select
              onChange={(event) => setSavedNameToLoad(event.target.value)}
              value={savedNameToLoad}
            >
              <option value="">Select saved monster</option>
              {savedNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <button onClick={handleLoad} type="button">
              Load
            </button>
            <button
              className="danger"
              onClick={handleDeleteSaved}
              type="button"
            >
              Delete
            </button>
            <button onClick={handleExport} type="button">
              Export JSON
            </button>
          </div>
          {message && <p className="message">{message}</p>}
        </section>

        <section className="card">
          <h3>Basic Information</h3>
          <input
            onChange={(event) => updateMonster("name", event.target.value)}
            placeholder="Monster name"
            type="text"
            value={monster.name}
          />
          <div className="inline-grid">
            <select
              onChange={(event) => updateMonster("size", event.target.value)}
              value={monster.size}
            >
              <option value="">Select size</option>
              {SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <select
              onChange={(event) => updateMonster("type", event.target.value)}
              value={monster.type}
            >
              <option value="">Select type</option>
              {MONSTER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <select
              onChange={(event) =>
                updateMonster("alignment", event.target.value)
              }
              value={monster.alignment}
            >
              <option value="">Select alignment</option>
              {ALIGNMENTS.map((alignment) => (
                <option key={alignment} value={alignment}>
                  {alignment}
                </option>
              ))}
            </select>
          </div>
          <textarea
            onChange={(event) =>
              updateMonster("description", event.target.value)
            }
            placeholder="Description"
            rows={3}
            value={monster.description}
          />
        </section>

        <section className="card">
          <h3>Core Stats</h3>
          <div className="ability-grid">
            {(["str", "dex", "con", "int", "wis", "cha"] as const).map(
              (ability) => (
                <label key={ability}>
                  {ability.toUpperCase()}
                  <input
                    min={1}
                    onChange={(event) =>
                      updateMonster(ability, Number(event.target.value) || 1)
                    }
                    type="number"
                    value={monster[ability]}
                  />
                  <span className="muted">
                    {formatModifier(monster[ability])}
                  </span>
                </label>
              ),
            )}
          </div>
          <label>
            Proficiency Bonus
            <input
              min={2}
              onChange={(event) =>
                updateMonster("profBonus", Number(event.target.value) || 2)
              }
              type="number"
              value={monster.profBonus}
            />
          </label>
        </section>

        <section className="card">
          <h3>Defense and Speed</h3>
          <div className="inline-grid">
            <label>
              AC
              <input
                min={1}
                onChange={(event) =>
                  updateMonster("ac", Number(event.target.value) || 1)
                }
                type="number"
                value={monster.ac}
              />
            </label>
            <label>
              Armor Type
              <select
                onChange={(event) =>
                  updateMonster("armorType", event.target.value)
                }
                value={monster.armorType}
              >
                {ARMOR_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label>
              HP
              <input
                min={1}
                onChange={(event) =>
                  updateMonster("hp", Number(event.target.value) || 1)
                }
                type="number"
                value={monster.hp}
              />
            </label>
            <label>
              Hit Dice
              <input
                onChange={(event) =>
                  updateMonster("hitDice", event.target.value)
                }
                type="text"
                value={monster.hitDice}
              />
            </label>
          </div>
          <div className="inline-grid">
            <label>
              Walk
              <input
                min={0}
                onChange={(event) =>
                  updateMonster("walkSpeed", Number(event.target.value) || 0)
                }
                type="number"
                value={monster.walkSpeed}
              />
            </label>
            <label>
              Fly
              <input
                min={0}
                onChange={(event) =>
                  updateMonster("flySpeed", Number(event.target.value) || 0)
                }
                type="number"
                value={monster.flySpeed}
              />
            </label>
            <label>
              Swim
              <input
                min={0}
                onChange={(event) =>
                  updateMonster("swimSpeed", Number(event.target.value) || 0)
                }
                type="number"
                value={monster.swimSpeed}
              />
            </label>
            <label>
              Climb
              <input
                min={0}
                onChange={(event) =>
                  updateMonster("climbSpeed", Number(event.target.value) || 0)
                }
                type="number"
                value={monster.climbSpeed}
              />
            </label>
            <label>
              Burrow
              <input
                min={0}
                onChange={(event) =>
                  updateMonster("burrowSpeed", Number(event.target.value) || 0)
                }
                type="number"
                value={monster.burrowSpeed}
              />
            </label>
          </div>
        </section>

        <section className="card">
          <h3>Challenge Rating</h3>
          <div className="inline-grid">
            <select
              onChange={(event) => applyChallengeRating(event.target.value)}
              value={monster.cr}
            >
              {CHALLENGE_RATINGS.map((rating) => (
                <option key={rating.cr} value={rating.cr}>
                  {rating.cr}
                </option>
              ))}
            </select>
            <p className="muted">{crMeta.xp.toLocaleString()} XP</p>
          </div>
        </section>

        {renderDynamicSection("traits", "Traits")}
        {renderDynamicSection("actions", "Actions")}
        {renderDynamicSection("bonusActions", "Bonus Actions")}
        {renderDynamicSection("reactions", "Reactions")}
      </section>

      <section className="preview">
        <article className="stat-block">
          <h2>{monster.name || "Monster Name"}</h2>
          <p>
            <em>
              {(monster.size || "Medium").trim()}{" "}
              {(monster.type || "humanoid").toLowerCase()},{" "}
              {(monster.alignment || "neutral").toLowerCase()}
            </em>
          </p>
          <hr />
          <p>
            <strong>Armor Class</strong> {monster.ac}
            {monster.armorType !== "Unarmored" ? ` (${monster.armorType})` : ""}
          </p>
          <p>
            <strong>Hit Points</strong> {monster.hp}
            {monster.hitDice ? ` (${monster.hitDice})` : ""}
          </p>
          <p>
            <strong>Speed</strong> {speedParts.join(", ") || "30 ft."}
          </p>
          <hr />
          <div className="ability-preview">
            {(["str", "dex", "con", "int", "wis", "cha"] as const).map(
              (ability) => (
                <div key={ability}>
                  <strong>{ability.toUpperCase()}</strong>
                  <span>
                    {monster[ability]} ({formatModifier(monster[ability])})
                  </span>
                </div>
              ),
            )}
          </div>
          <hr />
          <p>
            <strong>Challenge</strong> {monster.cr} (
            {crMeta.xp.toLocaleString()} XP)
          </p>
          <p>
            <strong>Proficiency Bonus</strong> +{monster.profBonus}
          </p>
          {monster.description && (
            <>
              <hr />
              <p>{monster.description}</p>
            </>
          )}
          {(["traits", "actions", "bonusActions", "reactions"] as const).map(
            (section) => {
              const labelMap: Record<DynamicSection, string> = {
                traits: "Traits",
                actions: "Actions",
                bonusActions: "Bonus Actions",
                reactions: "Reactions",
              };
              const entries = monster[section].filter(
                (item) => item.name || item.description,
              );
              if (entries.length === 0) {
                return null;
              }
              return (
                <div key={section}>
                  <hr />
                  <h4>{labelMap[section]}</h4>
                  {entries.map((entry) => (
                    <p key={entry.id}>
                      <strong>{entry.name || "Unnamed"}.</strong>{" "}
                      {entry.description}
                    </p>
                  ))}
                </div>
              );
            },
          )}
        </article>
      </section>
    </main>
  );
}

export default App;
