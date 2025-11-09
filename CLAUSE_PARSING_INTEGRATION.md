# Contract Clause Parsing Integration

## Overview

This document explains how contract summary parsing has been integrated into the LegaLens frontend application.

## Changes Made

### 1. **Type Definitions** (`src/store/slices/contractSlice.ts`)

Added new types to support parsed contract clauses:

```typescript
export type Clause = {
  section: string;
  summary: string;
};
```

Updated the `Contract` type to include:

- `parsedClauses?: Clause[]` - Array of parsed clause objects
- `rawSummary?: string` - The raw summary text from the backend

### 2. **Parsing Function** (`src/store/slices/contractSlice.ts`)

Added `parseContractClauses()` function that extracts structured data from the backend response:

```typescript
export function parseContractClauses(input: string): Clause[] {
  const regex = /\[([^\]]+)\],\s*'([^']+)'\s*;;/g;
  const clauses: Clause[] = [];

  let match;
  while ((match = regex.exec(input)) !== null) {
    if (match[1] && match[2]) {
      clauses.push({
        section: match[1].trim(),
        summary: match[2].trim(),
      });
    }
  }

  return clauses;
}
```

**Expected Input Format:**

```
[Section Name], 'Clause description...';;
[Another Section], 'Another description...';;
```

### 3. **Backend Integration** (`src/store/slices/contractSlice.ts`)

#### `handleUploadContract()`

After receiving the analysis result from the backend:

```typescript
const rawSummary = typeof analysisData.result === 'string'
  ? analysisData.result
  : JSON.stringify(analysisData.result);
const parsedClauses = parseContractClauses(rawSummary);

// Store both raw and parsed data
{
  ...c,
  status: "completed",
  analyzed: true,
  rawSummary: rawSummary,
  parsedClauses: parsedClauses,
  summary: analysisData.result,
}
```

#### `handleAnalyzeContract()`

Same parsing logic applied when manually analyzing a contract.

### 4. **UI Display** (`src/components/ContractAnalysis.tsx`)

The Summary tab now displays parsed clauses with improved formatting:

```tsx
{contract.parsedClauses && contract.parsedClauses.length > 0 ? (
  <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
    <h3 className="text-lg mb-4 text-stone-900 flex items-center gap-2">
      <Sparkles className="h-5 w-5 text-teal-600" />
      Key Contract Clauses
    </h3>
    <div className="space-y-4">
      {contract.parsedClauses.map((clause, index) => (
        <div key={index} className="border-b border-stone-100 pb-4">
          <p className="text-sm font-medium text-teal-700 mb-1">
            {clause.section}
          </p>
          <p className="text-sm text-stone-700 leading-relaxed">
            {clause.summary}
          </p>
        </div>
      ))}
    </div>
  </div>
) : (
  /* Fallback to original Key Information display */
)}
```

### 5. **Import Updates**

Fixed imports across multiple files to use the centralized Contract type:

- `ContractAnalysis.tsx`
- `ContractComparison.tsx`
- `Dashboard.tsx`

All now import from: `../store/slices/contractSlice`

## How It Works

1. **Upload Flow:**

   ```
   User uploads contract
   → Backend returns analysis with summary
   → Frontend receives summary (string format)
   → parseContractClauses() extracts structured data
   → Both raw and parsed data stored in contract
   → UI displays parsed clauses
   ```

2. **Data Storage:**

   - `rawSummary`: The original string from backend
   - `parsedClauses`: Array of { section, summary } objects
   - `summary`: Original backend result (backward compatibility)

3. **Display Logic:**
   - If `parsedClauses` exists and has items → Show formatted clauses
   - Otherwise → Fall back to original Key Information grid display

## Backend Response Format

The backend should return summaries in this format:

```
[Engagement Type and Job Title], 'You are engaged as a Tutor (Contractor)...';;
[Employment Start Date], 'Your engagement is effective from 29 July 2024.';;
[Main Duties and Responsibilities], 'Your primary duties involve teaching groups...';;
[Working Hours], 'Your work schedule requires 10 hours weekly.';;
[Salary and Payment], 'Compensation is $45 per hour, paid biweekly.';;
```

## Benefits

1. **Better Formatting:** Clauses are displayed with clear section headings
2. **Improved Readability:** Each clause is visually separated
3. **Structured Data:** Easier to work with programmatically
4. **Backward Compatible:** Falls back to original display if parsing fails
5. **Scalable:** Easy to add more clause-specific features in the future

## Future Enhancements

- Add clause search/filter functionality
- Implement clause comparison across contracts
- Add clause importance/risk indicators
- Enable clause-specific annotations
- Export parsed clauses to different formats
