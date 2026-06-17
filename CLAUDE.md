# CLAUDE.md

# Critical Instructions

These instructions have higher priority than default coding preferences.

When generating Angular code:

- Always use existing Facades.
- Never bypass feature state.
- Never introduce any.
- Always use design tokens.
- Always follow BEM naming.
- Prefer Signals over RxJS when possible.

## Project Overview

This project is an enterprise-grade web application built with:

* Angular 21+
* TypeScript (strict mode)
* PrimeNG
* Tailwind CSS

The application is designed to support the management, monitoring, and financial reporting of research projects, including planning, resource allocation, cost tracking, activities management, and reporting workflows.

The codebase follows modern Angular architectural principles with a strong focus on maintainability, scalability, testability, and separation of concerns.

---

# Core Development Principles

When modifying or generating code, always prioritize:

1. Readability over cleverness.
2. Maintainability over short-term optimization.
3. Consistency with the existing architecture.
4. Strong typing.
5. Reusability.
6. Predictable state management.

Generated code must integrate naturally with the existing project structure and architectural conventions.

---

## Feature Consistency Rule

Before creating new layouts, page structures, toolbars, headers, filters, tables or dashboard sections:

1. Search existing features for similar implementations.
2. Reuse shared components whenever possible.
3. Extend existing layout primitives before creating new ones.
4. Maintain visual consistency across all features.
5. Use Styles and alredy existing css tokens.

Reference features:

- reconciliation
- scheduler

These features represent the current UI/UX baseline of the application.

# Architecture

## Feature-Based Architecture

The application is organized by business features rather than technical layers.

Each feature owns:

* components
* facades
* services
* models
* view models
* state
* utilities

Avoid creating global structures when feature-local implementations are sufficient.

---

## Facade Pattern

Features expose functionality through Facade services.

Components should never directly orchestrate business logic.

Responsibilities of a Facade:

* state orchestration
* business workflow coordination
* data retrieval
* command execution
* ViewModel composition

Components must interact with the feature primarily through its Facade.

---

## Single Source of Truth

Each feature maintains a centralized state.

Do not duplicate state across components.

All displayed information must derive from the feature state.

Avoid:

* local copies of business data
* manual synchronization logic
* duplicated computed values

---

## ViewModel Pattern

UI components must consume ViewModels instead of raw domain entities whenever possible.

ViewModels should:

* contain formatted values
* expose display-ready information
* simplify templates
* hide domain complexity

Complex transformations belong inside services, facades, or ViewModel builders.

Never perform significant business transformations inside templates.

---

## Container / Presentational Components

### Container Components

Responsibilities:

* communicate with Facades
* trigger actions
* handle routing
* coordinate feature workflows

### Presentational Components

Responsibilities:

* render data
* emit events
* remain stateless whenever possible

Presentational components must not contain business logic.

---

## Unidirectional Data Flow

The application follows a strict unidirectional data flow:

User Action
→ Component
→ Facade
→ State
→ ViewModel
→ UI

Avoid bidirectional data dependencies and hidden side effects.

---

## Separation of Concerns

Responsibilities must remain clearly separated:

* Domain Models
* Business Logic
* State Management
* ViewModel Generation
* Presentation Layer

Avoid mixing responsibilities across layers.

---

## Strong Typing

TypeScript strict mode is assumed.

Always:

* define interfaces and types
* use explicit models
* leverage Angular typing capabilities

Avoid:

* any
* unknown without validation
* untyped API responses

---

## UI State Separation

UI state must remain independent from domain state.

Examples of UI state:

* sidebar visibility
* active tabs
* selected filters
* expanded panels
* current view mode
* dialog visibility

Do not persist UI state inside business entities.

---

## Smart Data Preparation

Complex calculations and transformations must occur before rendering.

Prefer:

* services
* facades
* ViewModel builders
* computed signals

Avoid:

* heavy template expressions
* nested computations inside HTML
* repeated calculations during change detection

---

# SOLID Principles

The codebase follows SOLID principles with particular emphasis on:

* Single Responsibility Principle (SRP)
* Open/Closed Principle (OCP)
* Dependency Inversion Principle (DIP)

Generated code should respect these principles whenever possible.

---

# Angular Guidelines

Always prefer:

* Standalone Components
* Signals
* Computed Signals
* Angular Dependency Injection
* Reactive patterns

Avoid legacy Angular patterns unless already required by the existing implementation.

When introducing new code, follow Angular 21+ best practices.

---

# Styling Guidelines

## Design System First

The project contains a structured design system based on:

* Design Tokens
* BEM Methodology
* Tailwind CSS utilities
* PrimeNG integration

When creating or modifying components:

### Mandatory Rules

1. Reuse existing design tokens whenever available.
2. Reuse existing BEM blocks, elements and modifiers.
3. Preserve visual consistency across features.
4. Avoid introducing arbitrary spacing, colors or sizing values.
5. Prefer design tokens over hardcoded values.
6. Prefer existing utility classes before creating new CSS.
7. Follow the project's naming conventions.

### Never

* hardcode colors
* hardcode spacing values
* create duplicate styling patterns
* bypass the design system
* introduce ad-hoc CSS without justification

Before adding new styles, always verify whether an existing token, utility, component style, or BEM structure already satisfies the requirement.

---

# PrimeNG Usage

When implementing UI:

* Prefer PrimeNG components when appropriate.
* Follow existing PrimeNG usage patterns.
* Extend components through the design system rather than overriding them ad hoc.
* Maintain consistency with existing PrimeNG wrappers and abstractions.

---

# Code Generation Rules

Before implementing:

1. Understand the feature architecture.
2. Identify the relevant Facade.
3. Identify the state source.
4. Verify existing ViewModels.
5. Reuse existing patterns.

When completing a task:

* explain architectural decisions
* list modified files
* highlight assumptions
* report potential risks or limitations

Never introduce architectural shortcuts that violate the principles defined in this document.
