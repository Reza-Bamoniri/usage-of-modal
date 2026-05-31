# React 19 Portal Demo — User Management

Educational walkthrough: theory first, then build step by step. Each step explains **what happened** and **why**.

Run the app: `npm run dev` · Build: `npm run build`

---

## Part 1 — Theory

### Two trees: React vs DOM

| | React tree (logical) | DOM tree (physical) |
|---|---------------------|---------------------|
| **What it is** | Parent/child relationships between **components** | Actual HTML nodes in the browser |
| **Usually** | They match: parent component → nested DOM | Same nesting as JSX |
| **With a portal** | **Unchanged** — modal is still a child of `UserManagementPage` in React | **Different** — modal DOM is inserted under `#modal-root`, not inside the list |

A portal does **not** move the component “outside React.” It only changes **where DOM nodes are mounted**.

### `createPortal` API

```ts
import { createPortal } from 'react-dom'

createPortal(children, domNode)
```

React will:

1. **Render** `children` as part of the same React subtree (props, state, context, events stay connected).
2. **Commit** the resulting DOM **into** `domNode` (e.g. `#modal-root`), not where JSX would normally appear.

**React tree = logical ownership. DOM tree = visual placement.**

### Why modals need a portal

A delete confirmation needs:

- Full-viewport overlay (`position: fixed`)
- High `z-index` above the page
- No clipping from parents with `overflow: hidden`, `transform`, `filter`, etc.

Rendering the modal **inside** a list row or card lets parent CSS **clip** or **mis-layer** the overlay. Mounting under `#modal-root` (sibling of `#root`) avoids that.

### What portals are not

- **Not** a second React app — one `createRoot` on `#root` is enough.
- **Not** for escaping React state — `onConfirm` / `onCancel` still come from the page.
- **Not** only for modals — tooltips, dropdowns, and toasts often use the same pattern.

### Mental model

Think of a portal as **two wires from one component**:

- **Wire A (React)** — parent/child in the component tree → state, props, context, events
- **Wire B (DOM)** — actual HTML nodes → painted into `#modal-root`, not under the list

Both wires start at `<Modal>`. Only **Wire B** takes a detour.

#### Side-by-side: React tree vs DOM tree

**React tree** — `DeleteConfirmModal` is written *inside* `.page` in JSX, so it stays a child of `UserManagementPage` in React.

**DOM tree** — nothing from `DeleteConfirmModal` / `Modal` is inserted under `.page`. `createPortal` commits that subtree under `#modal-root` instead.

```
REACT (ownership)                         DOM (placement) — modal CLOSED

App                                       html
└── UserManagementPage                    └── body
    └── div.page                              ├── div#root          ← createRoot() in main.tsx
        ├── header.page-header                │   └── div.page
        ├── UserList                          │       ├── header.page-header
        └── DeleteConfirmModal  ◄── JSX here  │       │   ├── h1
            └── Modal (isOpen: false)         │       │   └── p.page-subtitle
                → returns null                │       └── ul.user-list
                                              │           ├── li.user-row …
                                              │           ├── li.user-row …
                                              │           └── li.user-row …
                                              │       (no modal nodes here)
                                              └── div#modal-root   ← empty
```

```
REACT (ownership) — same as above           DOM (placement) — modal OPEN

… DeleteConfirmModal                        html
    └── Modal (isOpen: true)                └── body
        └── createPortal(…)                     ├── div#root
            ├── div.modal-overlay                 │   └── div.page
            └── div.modal-dialog                      │       ├── header…
                    ├── h2                          │       └── ul.user-list …
                    ├── p                           │       (still no modal here)
                    └── div.modal-actions           │
                                                    └── div#modal-root   ◄── portal target
                                                        └── div.modal-overlay   position: fixed; inset: 0
                                                            └── div.modal-dialog   role="dialog"
                                                                ├── h2#delete-modal-title
                                                                ├── p
                                                                └── div.modal-actions
                                                                    ├── button Cancel
                                                                    └── button Confirm
```

**Key placement facts**

| Question | Answer |
|----------|--------|
| Where does `createRoot` attach? | `#root` only (`main.tsx`) |
| Are `#root` and `#modal-root` nested? | **No** — they are **siblings** under `<body>` (`index.html`) |
| If we did *not* use a portal, where would modal DOM go? | Inside `div.page`, after `ul.user-list` (where JSX sits) |
| With a portal, where does modal DOM go? | Only under `#modal-root`, never under `#root` |
| What does DevTools show inside `#root` when modal is open? | Page + list only — overlay is **not** a descendant of `#root` |

#### DOM tree (placement) — detailed

`index.html` defines the **document skeleton** before React runs:

```html
<body>
  <div id="root"></div>        <!-- entire app UI -->
  <div id="modal-root"></div>  <!-- portaled overlays only -->
</body>
```

React never moves these containers — it only **fills** them.

**1. Idle (no delete dialog)**

```
body
├── #root                          ← React app boundary
│   └── .page
│       ├── .page-header
│       │   ├── h1
│       │   └── p.page-subtitle
│       └── ul.user-list
│           └── li.user-row × N
│               ├── .user-info (.user-name, .user-email)
│               └── button [Delete]
└── #modal-root                    ← exists in HTML, zero children
```

**2. Open (`userToDelete` set, `Modal` portaling)**

```
body
├── #root                          ← unchanged structure; modal NOT appended here
│   └── .page
│       ├── .page-header …
│       └── ul.user-list …
│
└── #modal-root                    ← createPortal(..., modalRoot) inserts HERE
    └── .modal-overlay             ← fixed full-screen backdrop (z-index in CSS)
        └── .modal-dialog          ← centered card
            ├── h2#delete-modal-title
            ├── p (user name + email)
            └── .modal-actions
                ├── button.btn-secondary  [Cancel]
                └── button.btn-danger     [Confirm]
```

**3. Close (`userToDelete = null`)**

React unmounts the portal subtree → `#modal-root` returns to **empty** (same as idle). `#root` list is unchanged unless user clicked Confirm.

```
createPortal(children, domNode)

  children  ──►  built by React as descendants of <Modal> in the fiber tree
  domNode   ──►  document.getElementById('modal-root')  (must exist in HTML)

  Result: children’s DOM nodes are siblings under #modal-root, not under .page
```

#### Mermaid — ownership vs placement

```mermaid
flowchart TB
  subgraph react["React component tree (ownership)"]
    App --> UMP["UserManagementPage"]
    UMP --> UL["UserList"]
    UMP --> DCM["DeleteConfirmModal (JSX inside .page)"]
    DCM --> M["Modal"]
    M --> UI["modal-overlay + modal-dialog"]
  end

  subgraph domIdle["DOM when modal closed"]
    body1["body"]
    body1 --> root1["#root"]
    body1 --> mr1["#modal-root ∅"]
    root1 --> page1[".page"]
    page1 --> hdr1[".page-header"]
    page1 --> list1["ul.user-list → li.user-row…"]
  end

  subgraph domOpen["DOM when modal open"]
    body2["body"]
    body2 --> root2["#root — no modal descendants"]
    body2 --> mr2["#modal-root"]
    root2 --> page2[".page → header + ul.user-list"]
    mr2 --> ov[".modal-overlay"]
    ov --> dlg[".modal-dialog → h2, p, .modal-actions"]
  end

  UMP ==>|"normal render"| root1
  UMP ==>|"normal render"| root2
  M -.->|"createPortal → #modal-root"| mr2
```

**Placement vs stacking:** Because `#modal-root` is a direct child of `body` (not inside `.page`), `position: fixed` on `.modal-overlay` is relative to the **viewport**, and parent `overflow` / `transform` on `.page` cannot clip the backdrop.

#### Without portal vs with portal

| | Without portal (modal inside list/page) | With portal (this project) |
|---|----------------------------------------|----------------------------|
| **React tree** | Modal under page | Same — modal under page |
| **DOM location** | Deep inside `#root` / list | Top-level under `#modal-root` |
| **Risk** | `overflow`, `z-index`, `transform` on ancestors | Overlay covers full viewport reliably |
| **State** | `userToDelete` on page | Same — no second React root |

#### Event & state flow (Delete → Confirm)

```
User clicks Delete on a row
        │
        ▼
UserList calls onDeleteClick(user)     ← callback up (no portal yet)
        │
        ▼
UserManagementPage sets userToDelete     ← single source of truth
        │
        ▼
DeleteConfirmModal re-renders (user set)
        │
        ▼
Modal: isOpen true → createPortal(...)   ← DOM appears in #modal-root
        │
        ├── Cancel → onCancel → userToDelete = null → portal unmounts
        │
        └── Confirm → onConfirm → filter users + userToDelete = null
```

Events on Confirm/Cancel still hit handlers on `UserManagementPage` because React dispatches on the **fiber tree**, not on DOM parent chains.

#### Open / close lifecycle

| Phase | `userToDelete` | React | `#modal-root` in DOM |
|-------|----------------|-------|----------------------|
| Idle | `null` | `Modal` returns `null` | Empty |
| Open | `User` object | Portal renders overlay + dialog | Children mounted |
| Close | `null` again | Portal subtree unmounts | Empty again |

#### Three sentences to remember

1. **Portal = same React parent, different DOM parent.**
2. **`#modal-root` is a hole in the document where React may paint, while logic stays on the page component.**
3. **Closing the modal is just state (`userToDelete = null`); React cleans up portaled nodes automatically.**

#### Instructor check (DevTools)

1. Open the app → Elements: `#modal-root` is empty.
2. Click **Delete** → dialog nodes appear **under `#modal-root`**, not inside `<ul class="user-list">`.
3. Click **Cancel** → `#modal-root` is empty again; list unchanged in `#root`.

---

## Part 2 — Project structure

```
react/test/
├── index.html                 # #root + #modal-root (portal target)
├── WorkFlow.md                # This guide
├── package.json
├── vite.config.ts
└── src/
    ├── main.tsx               # App entry (createRoot on #root)
    ├── App.tsx                # Renders UserManagementPage
    ├── index.css              # Basic styles
    ├── types/
    │   └── user.ts            # User type
    ├── data/
    │   └── initialUsers.ts    # Seed users
    └── components/
        ├── Modal.tsx              # createPortal wrapper
        ├── DeleteConfirmModal.tsx # Dialog UI + Modal
        ├── UserList.tsx             # List + Delete buttons
        └── UserManagementPage.tsx   # State & handlers
```

---

## Part 3 — Build step by step

### Step 0 — Vite + React 19 shell

**What:** Vite, React 19, TypeScript; entry in `src/main.tsx`.

**What happened:** `createRoot` attaches the app to `#root` only.

**Why:** One React root is standard. The portal target is a **plain empty div** in HTML — we do not call `createRoot` on `#modal-root`.

```tsx
// src/main.tsx
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

---

### Step 1 — Portal target in HTML

**What:** Add `<div id="modal-root"></div>` next to `#root` in `index.html`.

**What happened:** Two mount regions: app UI in `#root`, modal UI in `#modal-root` (empty until React portals into it).

**Why:** `createPortal` needs a **real DOM node** that already exists. Defining it in HTML keeps the contract clear.

```html
<body>
  <div id="root"></div>
  <div id="modal-root"></div>
  <script type="module" src="/src/main.tsx"></script>
</body>
```

---

### Step 2 — Types and seed data

**What:** `User` type in `src/types/user.ts` and `initialUsers` in `src/data/initialUsers.ts`.

**What happened:** Shared shape for list rows and modal copy; no portal logic yet.

**Why:** Data first, UI second. The portal only cares about **when** to show UI (`userToDelete !== null`).

---

### Step 3 — App entry point

**What:** `App.tsx` renders only `UserManagementPage`.

**What happened:** Single feature page; lesson stays focused.

**Why:** Isolate the portal pattern before routing or layout complexity.

---

### Step 4 — Presentational list (`UserList`)

**What:** Map `users` to rows; each row has a **Delete** button that calls `onDeleteClick(user)`.

**What happened:** List has **no modal** and **no portal** — it only reports intent upward.

**Why:** **Lift state up.** The list should not own “who is being deleted”; the page does, so Confirm can update the same `users` array.

---

### Step 5 — Page state (`UserManagementPage`)

**What:**

| State | Purpose |
|-------|---------|
| `users` | List data |
| `userToDelete` | `null` = modal closed; `User` = modal open |

| Handler | Action |
|---------|--------|
| `handleDeleteClick` | Set `userToDelete` |
| `handleConfirmDelete` | Filter user out, clear `userToDelete` |
| `handleCancelDelete` | Clear `userToDelete` |

**What happened:** Delete sets state → re-render → `DeleteConfirmModal` gets a user. Still **no portal** until Step 6.

**Why:** Open/close is **state**. Portals solve **DOM placement**, not “how to show a dialog.”

---

### Step 6 — `Modal` with `createPortal` (core lesson)

**What:** `src/components/Modal.tsx` — import `createPortal` from `react-dom`; when `isOpen`, render overlay into `#modal-root`.

```tsx
const Modal = ({ isOpen, children }: ModalProps) => {
  if (!isOpen) return null

  const modalRoot = document.getElementById('modal-root')
  if (!modalRoot) {
    console.error('Portal target #modal-root was not found in index.html')
    return null
  }

  return createPortal(
    <div className="modal-overlay" role="presentation">
      {children}
    </div>,
    modalRoot,
  )
}
```

**What happened (inside React):**

1. `isOpen === false` → return `null` → nothing in `#modal-root`.
2. `isOpen === true` → React builds overlay + `children` under `Modal` in the **React** tree.
3. `createPortal(..., modalRoot)` → DOM is inserted under `#modal-root`.
4. `isOpen` becomes false → React **unmounts** portaled nodes from `#modal-root`.

**Why each part:**

| Line | Why |
|------|-----|
| Early `return null` | Avoid DOM lookup when closed |
| `getElementById('modal-root')` | Second argument must be a DOM `Element` |
| Guard + `console.error` | Fail clearly if Step 1 was skipped |
| Overlay inside portal | Backdrop is top-level; `position: fixed` works |

**DevTools check:** When the modal is open, dialog markup is under `#modal-root`, not inside the `<ul>`.

---

### Step 7 — `DeleteConfirmModal` (composition)

**What:** Wrap dialog content in `<Modal isOpen={user !== null}>` with title, message, Cancel, and Confirm.

**What happened:** Feature-specific UI; **one** portal abstraction in `Modal.tsx`.

**Why:** Reuse `Modal` for other overlays. `role="dialog"` and `aria-*` belong on the dialog box. `onConfirm` / `onCancel` still work because events follow the **React** tree, not DOM nesting.

---

### Step 8 — Styles and wiring

**What:** `index.css` for page, list, buttons, `.modal-overlay`, `.modal-dialog`. Page renders `UserList` and `DeleteConfirmModal` as siblings.

**What happened:** In **React**, modal is under the page. In **DOM**, list is in `#root`, modal in `#modal-root`.

**Why:** `.modal-overlay { position: fixed; inset: 0; }` only works reliably when ancestors do not clip or create a trapping stacking context.

---

### Step 9 — Verify behavior

| Action | Expected | Teaches |
|--------|----------|---------|
| **Delete** | Modal + backdrop appear | State opens UI; portal mounts DOM |
| **Cancel** | Modal closes; user remains | Unmount portaled tree; `userToDelete = null` |
| **Confirm** | User removed; modal closes | Same state owner updates `users` |
| **DevTools** | Dialog under `#modal-root` | DOM nesting ≠ React nesting |

---

## User flow

```
Click Delete
    → setUserToDelete(user)
    → DeleteConfirmModal opens (isOpen true)
    → Modal calls createPortal → DOM under #modal-root

Click Cancel
    → setUserToDelete(null)
    → Modal returns null → portal content unmounted

Click Confirm
    → filter user from users
    → setUserToDelete(null)
    → modal closes
```

---

## How `createPortal` works — quick reference

1. **HTML** defines `#modal-root` as a sibling of `#root`.
2. **Component** calls `createPortal(children, modalRoot)` when open.
3. **React** keeps `children` in the same fiber tree (state, context, events).
4. **Browser** paints those nodes inside `#modal-root`.
5. **Close** — `isOpen` false → React removes nodes from `#modal-root`.

---

## One-sentence summary

> A portal lets a component stay in your React tree for state and events, while its DOM is rendered elsewhere — here, a delete modal in `#modal-root` so it always sits on top of the page without fighting parent CSS.

---

## Possible extensions

- Close on **Escape**
- **Focus trap** inside the dialog
- **Click backdrop** to cancel
- `useEffect` to lock **body scroll** while open

All can reuse the same `Modal` component and portal target.
