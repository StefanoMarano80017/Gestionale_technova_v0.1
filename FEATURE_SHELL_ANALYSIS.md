# Feature Shell Layout Architecture Analysis

## Executive Summary

Both **reconciliation** and **scheduler** features follow an identical page-level structural pattern: a full-height flex column with toolbar at the top, scrollable content in the middle, and optional footer elements. The visual consistency and shared architectural principles suggest that a reusable feature-shell layout abstraction is viable and beneficial for future features.

**Recommendation:** Extract layout primitives (not monolithic components) that formalize this pattern without introducing unnecessary abstractions or configuration complexity.

---

## 1. Shared Structure Analysis

### 1.1 Overall Page Skeleton

Both features follow this identical pattern:

```
┌─────────────────────────────────────┐
│  TOOLBAR / FILTERBAR (32-52px)      │  ← app-scheduler-toolbar, app-recon-toolbar
├─────────────────────────────────────┤
│                                     │
│  CONTENT AREA (flex: 1, min-h: 0)  │  ← app-scheduler, app-reconciliation-matrix
│  Scrollable, full-bleed             │
│                                     │
├─────────────────────────────────────┤ (Optional)
│  FOOTER (32px) — pagination/status  │  ← p-paginator, minimap controls
└─────────────────────────────────────┘
```

### 1.2 Container Component Structure

#### Reconciliation Page
- **reconciliation-page.ts** (thin page)
  - Imports: ReconciliationMatrix
  - Template: Single child component
  - Style: :host flex column (52px toolbar height)

#### Scheduler Page  
- **scheduler-page.ts** (thin page)
  - Imports: SchedulerFeature
  - Template: Single child component
  - Style: :host flex column

#### Orchestrator Components
- **reconciliation-matrix** (ReconciliationMatrix)
  - Role: Container/orchestrator
  - Responsibilities: State management, facade interaction, composed layout
  - Layout: Toolbar + Banner + Content Area
  - Structure: Flex column, full-height

- **SchedulerFeature**
  - Role: Container/orchestrator
  - Responsibilities: State management, facade interaction, composed layout
  - Layout: Toolbar + Content Area + Optional Minimap + Footer
  - Structure: Flex column, full-height

### 1.3 Visual Regions

#### Toolbar Region (Consistent)
Both toolbars:
- **Height**: 52px (fixed, flex-shrink: 0)
- **Layout**: Horizontal, flex-based clusters left/right
- **Content**: Project/version selectors, date range, horizon toggles, action buttons
- **Design**: PrimeNG Toolbar wrapper (scheduler) or custom flex container (reconciliation)
- **Styling**: 
  - `--ts-h: 32px` (control height)
  - `background: var(--p-surface-subpanel)`
  - `border-bottom: 1px solid var(--border)`
  - `padding: 0 14px`
  - `gap: 10px`

#### Content Area (Full-Bleed)
Both content areas:
- **Layout**: `flex: 1; min-height: 0;` (critical for scroll containment)
- **Scrolling**: Internal overflow auto
- **Background**: `var(--p-surface-panel)` or `var(--p-content-background)`
- **Border**: Top border from PrimeNG (scheduler) or margin (reconciliation)

**Reconciliation specifics:**
- Has optional "sim-banner" between toolbar and content (8px padding, primary-weak background)
- Content wraps a `.stage` > `.scroller` > `.grid` structure
- Scroller has `custom-scrollbar` class

**Scheduler specifics:**
- Content area has `relative` positioning for overlays
- Optional minimap strip (flex: 0, 32px height)
- Optional paginator footer (py-2, flex items center justify-between)

#### Footer Region (Optional, Feature-Specific)
- **Scheduler**: Paginator + split-button controls (minimap toggle)
- **Reconciliation**: None (but could have banner)

### 1.4 Design Token Usage (Consistent)

Both leverage the same token hierarchy:

```
:root tokens (global)
  ├─ --p-surface-* (PrimeNG core)
  └─ --color-* (semantic)
      └─ aliased as --ts-* (component cascade)
```

**Token cascade in both:**
- `--ts-h`: Control height (32px)
- `--ts-radius`: Border radius (7px, var(--radius-md))
- `--ts-border`, `--ts-text`, `--ts-primary`: Colors
- `--ts-mono`, `--ts-sans`: Typography

**Custom properties on :host:**
- `background`, `color` set in :host
- Cascade to children via inheritance
- No hardcoded values in component CSS

### 1.5 Tailwind Usage

**SchedulerFeature:**
- Heavy Tailwind: `h-full`, `w-full`, `flex`, `flex-col`, `overflow-hidden`, `bg-[var(--p-surface-panel)]`
- Benefit: Rapid layout control without custom CSS
- Limitation: Mixes layout concerns into template

**ReconciliationMatrix:**
- Minimal Tailwind (only in templates for specific regions)
- CSS classes for layout primitives (`.stage`, `.scroller`, `.grid`)
- More explicit, CSS-first approach

### 1.6 PrimeNG Integration

**Shared components used in both:**
- `p-datepicker` (range selection)
- `p-selectbutton` (segmented buttons)
- `p-toolbar` (scheduler only; reconciliation uses flex)
- `p-paginator` (scheduler only)
- `p-button` (various)
- `p-tooltip`, `p-popover` (contextual)

**Key insight:** Both create custom wrappers (ProjectSelectorComponent, EmployeeSelectorComponent, MonthStepper) around PrimeNG inputs rather than using PrimeNG directly. This follows the architecture principle of adapting third-party components through shared abstractions.

### 1.7 Responsive Behaviors

**Toolbar:**
- `flex-wrap: wrap` on reconciliation (allows stacking)
- Cluster-based organization (left/right, adapts internally)
- Controls stay same height across both

**Content area:**
- No specific responsive breakpoints in layout CSS
- Scrolling handles overflow (x-scroll for scheduler timeline, y-scroll for reconciliation grid)
- Full-viewport adaptation via `flex: 1; min-height: 0;`

---

## 2. Reusability Assessment

### 2.1 What Can Be Extracted (High Confidence)

✅ **Layout Primitives**

1. **Feature Page Shell** (layout container)
   - Container: Full-height flex column
   - Children slots: toolbar, content, footer
   - Controls flex flow, spacing, borders
   - **Rationale:** Both pages follow identical structure; abstraction adds clarity without hidden cost

2. **Feature Toolbar Container** (flex-based cluster layout)
   - Container: Horizontal flex, gap, padding, border-bottom
   - Children: Left cluster, right cluster
   - Provides spacing, alignment, design token defaults
   - **Rationale:** Identical in both features; no feature-specific logic needed

3. **Content Stage Container** (scrollable flex column)
   - Container: Full-height scrollable, `flex: 1; min-height: 0;`
   - Internal scroller class for custom scrollbar
   - Border top, background from tokens
   - **Rationale:** Critical for correct scroll containment; repeated in both

4. **Footer Bar Container** (horizontal flex, fixed height)
   - Container: Flex row, pagination-ready spacing
   - Children: Status left, paginator center, controls right
   - **Rationale:** Used by scheduler; future features likely need similar

### 2.2 What Should Remain Feature-Specific (High Confidence)

❌ **Feature-Unique Components**

1. **ReconciliationMatrix**
   - Orchestrates: State, data transformation, cell-detail dialogs
   - Contains: Pivot table, role grouping, person rows, cell rendering
   - **Why extract?** Would break encapsulation; features don't reuse pivot logic

2. **SchedulerFeature**
   - Orchestrates: Timeline vs. calendar, deadlines, pagination
   - Contains: Timeline canvas, calendar, minimap, resource panels
   - **Why extract?** Scheduler-specific; no other feature needs these subcomponents

3. **Toolbar Implementations**
   - `app-scheduler-toolbar`: Deadlines toggle, display mode, calendar controls
   - `app-recon-toolbar`: Simulation mode, version comparison, horizon selection
   - **Why extract?** Feature-specific controls; only shared pattern is container

4. **Shared Selectors** (ProjectSelectorComponent, EmployeeSelectorComponent, MonthStepper)
   - These are already extracted correctly; they're domain-agnostic UI primitives
   - Reused by both features' toolbars
   - **Recommendation:** Continue this pattern (no change needed)

### 2.3 Design System Compliance

✅ **Both features follow design system correctly:**

- **Design Tokens:** Both cascade from `:root` via semantic names (--color-*, --ts-*)
- **BEM Naming:** 
  - Reconciliation: `.r-toolbar`, `.r-seg`, `.r-vs`, `.r-range` (consistent prefix)
  - Scheduler: `.ts-cluster`, `.ts-range`, `.ts-segmented` (consistent prefix)
  - **Pattern:** Feature prefix (r-, ts-) + semantic block name
- **Tailwind:** Used judiciously; not overused
- **PrimeNG:** Customized via CSS variables; no ad-hoc style overrides

✅ **No inconsistencies found** — both maintain high design system fidelity.

### 2.4 Potential Over-Abstraction Risks

⚠️ **Risks to Avoid:**

1. **Creating a mega-component like `<app-feature-shell>`** with 20+ inputs/outputs
   - **Cost:** Increases cognitive load; forces configuration even for simple features
   - **Better:** Compose small, single-purpose layout primitives

2. **"One framework to rule them all"** — trying to handle toolbars, content, footers in one component
   - **Cost:** Ends up with conditional logic (if displayMode === ...) in the shell
   - **Better:** Separate shell (layout) from toolbar (control region) from content (data region)

3. **Extracting toolbar styling into a shared component**
   - **Cost:** Feature-specific controls (horizons, versions, deadlines) don't fit a generic toolbar
   - **Better:** Provide `.ts-toolbar` container class; each feature implements its own toolbar shape

4. **Forcing Tailwind adoption across all layouts**
   - **Cost:** Loses readability when Tailwind classes accumulate
   - **Better:** Provide optional Tailwind helpers; allow CSS classes as alternative

### 2.5 Missing or Inconsistent Patterns

⚠️ **Minor inconsistencies (not breaking, but worth noting):**

1. **Page-level :host styles vary slightly:**
   - reconciliation-page: `display: flex; flex-direction: column;`
   - scheduler-page: `display: block; flex: 1; min-height: 0;`
   - reconciliation-matrix: `display: flex; flex-direction: column; flex: 1;`
   - **Issue:** Parent/child flex props not always consistent
   - **Mitigation:** Provide a `.page-shell` base class that normalizes this

2. **Toolbar height references:**
   - reconciliation: `--ts-h: 32px;` (set in :host of matrix, not toolbar)
   - scheduler: `--ts-h: 32px;` (set in :host of toolbar)
   - **Issue:** Token location differs
   - **Mitigation:** Move `--ts-h` to `:root` (already done for `--ts-radius`, etc.)

3. **Border styling on content areas:**
   - Reconciliation: None (or implicit from grid)
   - Scheduler: `!border-t` (top border via Tailwind)
   - **Issue:** Visual inconsistency in borders
   - **Mitigation:** Provide a `.content-stage` class with consistent border defaults

---

## 3. Proposed Shared Components Hierarchy

### 3.1 Folder Structure

```
src/app/shared/layouts/
├── README.md (usage guide)
├── base-page-shell/
│   ├── base-page-shell.ts
│   ├── base-page-shell.html
│   ├── base-page-shell.css
│   └── base-page-shell.spec.ts
├── toolbar-container/
│   ├── toolbar-container.ts
│   ├── toolbar-container.html
│   ├── toolbar-container.css
│   └── toolbar-container.spec.ts
├── content-stage/
│   ├── content-stage.ts
│   ├── content-stage.html
│   ├── content-stage.css
│   └── content-stage.spec.ts
├── footer-bar/
│   ├── footer-bar.ts
│   ├── footer-bar.html
│   ├── footer-bar.css
│   └── footer-bar.spec.ts
└── styles/
    ├── _layout-tokens.scss (centralized --ts-* if needed)
    └── _layout-mixins.scss (flex helpers)
```

### 3.2 Component Definitions

#### `BasePageShell`
**Purpose:** Standardize page-level flex layout.

```typescript
@Component({
  selector: 'app-base-page-shell',
  template: `
    <div class="page-shell">
      <div class="page-shell__header">
        <ng-content select="[data-toolbar]" />
      </div>
      <div class="page-shell__content">
        <ng-content select="[data-content]" />
      </div>
      <div *ngIf="hasFooter()" class="page-shell__footer">
        <ng-content select="[data-footer]" />
      </div>
    </div>
  `,
})
export class BasePageShell {
  hasFooter = input(false);
}
```

**Usage:**
```html
<app-base-page-shell>
  <app-scheduler-toolbar data-toolbar />
  <app-scheduler data-content />
  <div data-footer>
    <p-paginator />
  </div>
</app-base-page-shell>
```

**Benefits:**
- Ensures consistent spacing, flex properties
- Centralizes page-level token defaults
- Forces explicit slots (improves readability)

---

#### `ToolbarContainer`
**Purpose:** Standardize toolbar layout (flex clusters, borders, padding).

```typescript
@Component({
  selector: 'app-toolbar-container',
  template: `
    <div class="toolbar-shell">
      <div class="toolbar-shell__left">
        <ng-content select="[data-left]" />
      </div>
      <div class="toolbar-shell__right">
        <ng-content select="[data-right]" />
      </div>
    </div>
  `,
})
export class ToolbarContainer {}
```

**Usage:**
```html
<app-toolbar-container>
  <div data-left>
    <app-project-selector />
    <app-month-stepper />
  </div>
  <div data-right>
    <button>Deadlines</button>
    <p-selectbutton />
  </div>
</app-toolbar-container>
```

**Benefits:**
- Enforces left/right cluster pattern
- Centralizes gap, padding, border-bottom
- Eliminates repeated `.ts-cluster` classes

---

#### `ContentStage`
**Purpose:** Scrollable content area with correct flex properties and border.

```typescript
@Component({
  selector: 'app-content-stage',
  template: `
    <div class="content-stage">
      <div class="content-stage__scroller">
        <ng-content />
      </div>
    </div>
  `,
})
export class ContentStage {
  @Input() hasBorder = true;
  @Input() borderColor = 'var(--p-surface-border)';
}
```

**Usage:**
```html
<app-content-stage [hasBorder]="true">
  <app-scheduler [vm]="vm$ | async" />
</app-content-stage>
```

**Benefits:**
- Encapsulates `flex: 1; min-height: 0;` (critical flex constraint)
- Provides scroller div with custom scrollbar styles
- Prevents scroll overflow bugs

---

#### `FooterBar`
**Purpose:** Fixed-height footer with pagination layout.

```typescript
@Component({
  selector: 'app-footer-bar',
  template: `
    <div class="footer-bar">
      <div class="footer-bar__left">
        <ng-content select="[data-left]" />
      </div>
      <div class="footer-bar__center">
        <ng-content select="[data-center]" />
      </div>
      <div class="footer-bar__right">
        <ng-content select="[data-right]" />
      </div>
    </div>
  `,
})
export class FooterBar {}
```

**Usage:**
```html
<app-footer-bar>
  <div data-left>
    <app-split-button>Live Sync</app-split-button>
  </div>
  <div data-center>
    <p-paginator />
  </div>
  <div data-right>
    <button (click)="toggleMinimap()">
      <i class="fa-solid fa-map"></i>
    </button>
  </div>
</app-footer-bar>
```

**Benefits:**
- Ensures consistent footer sizing, spacing
- Provides semantic regions (left/center/right)
- Simplifies pagination + action layout

---

### 3.3 CSS Organization

#### Shared layout tokens (in `:root` or layout-specific file)
```scss
:root {
  /* Already exist in _aliases.scss */
  --ts-h: 32px;
  --ts-radius: 7px;
  
  /* New: page shell specific (add to existing tokens) */
  --page-toolbar-height: 52px;
  --page-footer-height: 32px;
  --page-border-color: var(--p-surface-border);
}
```

#### Base layout class (BEM-style)
```scss
.page-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--p-surface-panel);
  color: var(--text);
}

.page-shell__header {
  flex-shrink: 0;
  height: var(--page-toolbar-height);
  border-bottom: 1px solid var(--page-border-color);
}

.page-shell__content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: var(--p-content-background);
}

.page-shell__footer {
  flex-shrink: 0;
  height: var(--page-footer-height);
  border-top: 1px solid var(--page-border-color);
  background: var(--p-surface-subpanel);
}
```

#### Toolbar container class
```scss
.toolbar-shell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 14px;
  height: 100%;
  background: var(--p-surface-subpanel);
}

.toolbar-shell__left,
.toolbar-shell__right {
  display: flex;
  align-items: center;
  gap: 10px;
  font-variant-numeric: tabular-nums;
}
```

---

## 4. Migration Strategy

### Phase 1: Extract Layout Primitives (1-2 days)

**Goal:** Create new layout components without touching existing features.

**Tasks:**
1. Create `src/app/shared/layouts/` folder structure
2. Implement `BasePageShell`, `ToolbarContainer`, `ContentStage`, `FooterBar` components
3. Write unit tests (focusing on flex properties, token inheritance)
4. Document usage patterns in README
5. Create CHANGELOG entry noting new exports

**Deliverable:** New layout library, fully tested, zero breaking changes.

**Validation:**
- All layout components standalone
- Each component's CSS isolated and tested
- Design tokens properly cascaded
- No hardcoded sizes or colors

---

### Phase 2: Migrate Reconciliation Feature (2-3 days)

**Goal:** Refactor reconciliation to use new layout primitives.

**Steps:**

1. **Update reconciliation-page.html:**
   ```html
   <app-base-page-shell>
     <app-reconciliation-matrix data-content />
   </app-base-page-shell>
   ```

2. **Update reconciliation-matrix.html:**
   Replace current structure:
   ```html
   <app-recon-toolbar class="filterbar" ... />
   @if (sim()) { <div class="sim-banner">...</div> }
   <div class="stage">...</div>
   ```
   With:
   ```html
   <app-toolbar-container>
     <app-recon-toolbar data-left />
   </app-toolbar-container>
   @if (sim()) { <div class="sim-banner">...</div> }
   <app-content-stage>
     <div class="grid" ...>...</div>
   </app-content-stage>
   ```

3. **Remove CSS duplication:**
   - Delete `:host` flex declarations in reconciliation-matrix.css (now in BasePageShell)
   - Delete `.filterbar` class (now in ToolbarContainer)
   - Delete `.stage`, `.scroller` class definitions (now in ContentStage)
   - Keep `.grid`, `.sim-banner`, cell-specific styles

4. **Update reconciliation-page CSS:**
   - Simplify to token defaults (remove flex declarations)

**Breaking Changes:** None (only internal restructuring).

**Testing:**
- Visual regression: Layout pixels unchanged
- Responsive: All breakpoints still work
- Accessibility: Focus order preserved
- Token inheritance: Verify --ts-* tokens still cascade

---

### Phase 3: Migrate Scheduler Feature (2-3 days)

**Goal:** Refactor scheduler to use new layout primitives.

**Steps:**

1. **Update scheduler-page.html:**
   ```html
   <app-base-page-shell>
     <app-SchedulerFeature data-content />
   </app-base-page-shell>
   ```

2. **Update SchedulerFeature.html:**
   Replace:
   ```html
   <div class="h-full m-0 flex flex-col overflow-hidden bg-[var(...)]">
     <div class="w-full h-full flex flex-col overflow-hidden">
       <app-scheduler-toolbar ... />
       <div class="flex-1 min-h-0 relative ...">
         <app-scheduler ... />
       </div>
       @if (...) { <app-scheduler-minimap ... /> }
       @if (...) { <div class="py-2 shrink-0 ..."> ... </div> }
     </div>
   </div>
   ```
   With:
   ```html
   <app-toolbar-container>
     <div data-left>
       <app-project-selector ... />
       <app-employee-selector ... />
       <p-datepicker ... />
       <p-selectbutton ... />
       <button class="ts-today">Oggi</button>
       @if (hasActiveFilters) { <button class="ts-clear-chip">...</button> }
     </div>
     <div data-right>
       @if (displayMode === 'scheduler') { <button class="ts-view-toggle">...</button> }
       <span class="ts-divider"></span>
       <p-selectbutton ... />
       <p-button icon="..." />
     </div>
   </app-toolbar-container>
   
   <app-content-stage>
     <app-scheduler ... />
   </app-content-stage>
   
   @if ((displayMode$ | async) !== 'calendar' && miniVisible()) {
     <app-scheduler-minimap ... />
   }
   
   @if ((displayMode$ | async) !== 'calendar') {
     <app-footer-bar>
       <div data-left>
         <app-split-button>Live Sync</app-split-button>
       </div>
       <div data-center>
         <p-paginator ... />
       </div>
       <div data-right>
         <app-split-button (rightClick)="toggleMinimap()">
           <i class="fa-regular fa-map"></i>
         </app-split-button>
       </div>
     </app-footer-bar>
   }
   ```

3. **Remove CSS duplication:**
   - Delete Tailwind layout classes (h-full, flex, flex-col, overflow-hidden, etc.)
   - Keep component-specific styles (split-button, scheduler internals)
   - Remove redundant :host flex (now in BasePageShell)

4. **Update SchedulerFeature.css:**
   - Remove or simplify (most layout is now in BasePageShell)

**Breaking Changes:** None (internal refactoring only).

**Testing:**
- Same as Phase 2 + modal/overlay behavior (minimap, deadline popover)

---

### Phase 4: Enable Future Feature Adoption (1 day)

**Goal:** Document and advertise the new layout system for new features.

**Tasks:**
1. Update README with best-practices guide
2. Create code snippets for common layouts (page + toolbar + content + footer)
3. Add to architecture documentation (CLAUDE.md)
4. Consider exporting from `shared/layouts/index.ts` for discoverability

**Adoption checklist for new features:**
- [ ] Page imports `BasePageShell`
- [ ] Toolbar uses `ToolbarContainer`
- [ ] Content area uses `ContentStage`
- [ ] Footer (if needed) uses `FooterBar`
- [ ] Feature tokens cascade from :root
- [ ] No hardcoded layout widths/heights

---

## 5. Styling Strategy

### 5.1 Design Token Hierarchy (Proposed)

```
:root (global, centralizes all --ts-* and --color-*)
  ├─ --ts-h: 32px (control height — already exists)
  ├─ --ts-radius: 7px (already exists)
  ├─ --page-toolbar-height: 52px (NEW)
  ├─ --page-footer-height: 32px (NEW)
  └─ --page-border-color: var(--p-surface-border) (NEW)

Feature :host (local overrides if needed)
  ├─ background: var(--p-surface-panel) (inherits, can override)
  ├─ color: var(--text) (inherits)
  └─ [feature-specific tokens] (background-secondary, etc.)

Component styles
  └─ Reference --ts-* and --page-* tokens (no hardcoding)
```

**Why this structure:**
1. **Reduces repetition:** Tokens defined once, inherited everywhere
2. **Enables theming:** Swap --p-* values at app level, all features update
3. **Prevents duplication:** No `.r-toolbar` vs `.ts-toolbar` style divergence
4. **Backward compatible:** Existing --ts-* tokens continue to work

### 5.2 BEM Naming for Layout Components

```scss
/* Page shell */
.page-shell {}
.page-shell__header {}
.page-shell__content {}
.page-shell__footer {}

/* Toolbar container */
.toolbar-shell {}
.toolbar-shell__left {}
.toolbar-shell__right {}

/* Content stage */
.content-stage {}
.content-stage__scroller {}

/* Footer bar */
.footer-bar {}
.footer-bar__left {}
.footer-bar__center {}
.footer-bar__right {}
```

**Rationale:**
- Consistent with existing patterns (`.r-toolbar`, `.ts-cluster`)
- Avoids collisions with feature-specific classes
- Clear parent/child relationships

### 5.3 PrimeNG Customization (No Changes Needed)

Both features already customize PrimeNG via CSS custom properties:
- `--p-surface-*`: Global PrimeNG theme colors
- `::-ng-deep` selectors: Surgical, isolated overrides (not ideal but necessary for PrimeNG components)

**Continue this pattern:**
- Extract PrimeNG token overrides to `_primeng-customization.scss`
- Keep feature-specific PrimeNG customizations in feature folders
- Avoid creating new PrimeNG wrappers for layout (PrimeNG doesn't own layout concerns)

### 5.4 Tailwind Integration (Recommendation)

**Current state:**
- SchedulerFeature: Heavy Tailwind usage (h-full, flex, flex-col, bg-[var(...)])
- ReconciliationMatrix: Minimal Tailwind (CSS classes preferred)

**Recommendation for extracted components:**
- **Provide both:** CSS classes (default) + Tailwind utilities (optional)
- **Example:** 
  ```html
  <!-- CSS-based (default, works everywhere) -->
  <app-base-page-shell class="page-shell">...</app-base-page-shell>
  
  <!-- Tailwind-enhanced (optional, for rapid iteration) -->
  <div class="h-screen flex flex-col overflow-hidden">
    <app-toolbar-container class="bg-blue-50" />
  </div>
  ```

**Why both?**
- Respects feature team preferences (some love Tailwind, others prefer CSS)
- Layout components export class names for CSS-first consumption
- Tailwind utilities can override or enhance without touching components

---

## 6. Risk Assessment & Mitigation

### 6.1 Low-Risk Areas

✅ **Layout primitives are low-risk because:**
- Flex properties are non-opinionated (any content fits)
- CSS is minimal and isolated
- No feature-specific business logic involved
- Easy to test (only verify flex properties, token inheritance)

---

### 6.2 Medium-Risk Areas

⚠️ **Areas requiring careful testing:**

1. **Token Cascade in Nested Components**
   - **Risk:** If a feature overrides `--ts-border` at feature level, children may inherit unexpectedly
   - **Mitigation:** Document token scoping rules; provide token override guide
   - **Testing:** Verify token values in child components via DevTools; test theme switches

2. **Scroll Containment**
   - **Risk:** If `min-height: 0` is removed, flex layout breaks and content scrolls incorrectly
   - **Mitigation:** Add explanatory comments in CSS; unit test that height is bounded
   - **Testing:** Render with tall content; verify scrollbar appears only in .content-stage__scroller

3. **Responsive Behavior in Mobile**
   - **Risk:** Toolbar clusters might stack or overflow on narrow viewports
   - **Mitigation:** Add `flex-wrap` to toolbar containers; test on 320px width
   - **Testing:** Simulate mobile devices; verify controls remain accessible

---

### 6.3 High-Risk Areas (Avoid)

❌ **Do NOT try to extract:**

1. **Feature-specific toolbar controls**
   - Risk: False reusability (scheduler deadlines ≠ reconciliation horizons)
   - Better: Keep in feature folders; use ToolbarContainer as layout shell only

2. **Content area variants (timeline vs. grid vs. calendar)**
   - Risk: Over-engineering (would need 10+ input properties)
   - Better: ContentStage is a dumb container; features provide their own content

3. **Modal/dialog/overlay system for layout**
   - Risk: Features have different overlay needs (cell details, resource panels, popvers)
   - Better: Features implement overlays independently; layout stays focused on page structure

---

## 7. Backward Compatibility & Rollout

### 7.1 Migration Does NOT Require:
- Breaking changes to component APIs
- Changes to data models
- Updates to state management (facades remain unchanged)
- Database migrations
- Deployment procedures

### 7.2 Migration Benefits:
- **Code clarity:** Layout intent is explicit (page shell vs. content vs. footer)
- **Consistency:** New features automatically follow the same pattern
- **Maintenance:** Fixes to layout (e.g., spacing bugs) propagate to all features
- **Testing:** Layout logic centralized and unit-testable

### 7.3 Rollout Timing:
- **Phase 1 (layout extraction):** Safe to deploy immediately (new exports, zero usage)
- **Phase 2 & 3 (migrations):** Deploy feature-by-feature; each feature can be reverted independently
- **Phase 4 (documentation):** Concurrent with phases 2-3

---

## 8. Implementation Guidelines

### 8.1 Acceptance Criteria for Each Phase

**Phase 1:**
- [ ] BasePageShell, ToolbarContainer, ContentStage, FooterBar all standalone
- [ ] All components have <5% CSS duplication
- [ ] Unit tests verify flex properties, not pixel values
- [ ] No console warnings about unused props
- [ ] CHANGELOG entry drafted

**Phase 2:**
- [ ] reconciliation-page and reconciliation-matrix refactored
- [ ] Visual regression: 0 pixel differences
- [ ] All existing tests pass
- [ ] Token inheritance verified via DevTools

**Phase 3:**
- [ ] SchedulerFeature refactored
- [ ] Visual regression: 0 pixel differences (including minimap, paginator)
- [ ] Modal/overlay behavior unchanged
- [ ] Theme switching works (light/dark modes)

**Phase 4:**
- [ ] README updated with examples
- [ ] Architecture documentation reflects new pattern
- [ ] Code snippets available for copy-paste

---

## 9. Conclusion

### Summary

Both **reconciliation** and **scheduler** features exhibit strong layout consistency and adherence to design principles. Extracting layout primitives (BasePageShell, ToolbarContainer, ContentStage, FooterBar) formalizesthis pattern without introducing unnecessary abstraction or configuration burden.

### Key Findings

1. ✅ **Pattern is real and repeated:** Both features use identical flex-column page structure
2. ✅ **Design system is solid:** Token inheritance works; BEM naming is consistent
3. ✅ **Extraction is safe:** Layout has no business logic; CSS is minimal and isolated
4. ⚠️ **Keep feature-specific logic separate:** Don't extract toolbar controls, content areas, or dialogs
5. 🎯 **Aim for composition, not configuration:** Layout components should be small and composable, not monolithic mega-components

### Recommendation

**Proceed with Phase 1 (layout extraction).** The pattern is clear, the risk is low, and the benefit is high (consistency, maintainability, new feature onboarding). Phases 2-3 can follow, refactoring features incrementally without blocking new feature work.

### Next Steps

1. Review this analysis with team leads (reconciliation owner, scheduler owner)
2. Confirm alignment on layout primitive definitions
3. Create Jira/Linear epic for Phase 1-4
4. Assign Phase 1 task to a developer for initial implementation
5. Schedule design review before Phase 2 migrations begin

---

**Analysis completed:** 2026-06-16  
**Analyst:** Claude Code v4.5  
**Status:** Ready for discussion & approval
