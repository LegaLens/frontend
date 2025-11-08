# Contract Review Parsing Integration

## Overview

This document explains how contract review parsing has been integrated into the LegaLens frontend application, building on the clause parsing functionality.

## Changes Made

### 1. **Type Definitions** (`src/store/slices/contractSlice.ts`)

Added new type for review issues:

```typescript
export type ReviewIssue = {
  section: string;
  issue: string;
  recommendation: string;
};
```

Updated the `Contract` type to include:

- `reviewIssues?: ReviewIssue[]` - Array of parsed review issue objects
- `rawReview?: string` - The raw review text from the backend

### 2. **Parsing Function** (`src/store/slices/contractSlice.ts`)

Added `parseReviewIssues()` function that extracts structured data from the review response:

```typescript
export function parseReviewIssues(input: string): ReviewIssue[] {
  // Remove escaped quotes at the beginning and end if present
  let cleanInput = input.trim();
  if (cleanInput.startsWith('\\"') && cleanInput.endsWith('\\"')) {
    cleanInput = cleanInput.slice(2, -2);
  } else if (cleanInput.startsWith('"') && cleanInput.endsWith('"')) {
    cleanInput = cleanInput.slice(1, -1);
  }

  // Regex to match: [Section], [Issue], [Recommendation];;
  const regex = /\[([^\]]+)\],\s*\[([^\]]+)\],\s*\[([^\]]+)\]\.?\s*;;/g;
  const issues: ReviewIssue[] = [];

  let match;
  while ((match = regex.exec(cleanInput)) !== null) {
    let section = match[1]?.trim();
    let issue = match[2]?.trim();
    let recommendation = match[3]?.trim();

    if (section && issue && recommendation) {
      // Clean up quotes from all fields
      section = section.replace(/^['"]/, "").replace(/['"]$/, "").trim();
      issue = issue.replace(/^['"]/, "").replace(/['"]$/, "").trim();
      recommendation = recommendation
        .replace(/^['"]/, "")
        .replace(/['"]$/, "")
        .trim();

      issues.push({ section, issue, recommendation });
    }
  }

  return issues;
}
```

**Expected Input Format:**

```
[Section Name], [Issue description...], [Recommendation text...];;
[Another Section], [Another issue...], [Another recommendation...];;
```

### 3. **Backend Integration** (`src/store/slices/contractSlice.ts`)

#### `handleGenerateReview()`

After receiving the review result from the backend:

```typescript
const rawReview = typeof data.result === 'string'
  ? data.result
  : typeof data === 'string'
  ? data
  : JSON.stringify(data.result || data);
const reviewIssues = parseReviewIssues(rawReview);

// Store both raw and parsed data
{
  ...c,
  hasReview: true,
  rawReview: rawReview,
  reviewIssues: reviewIssues,
}
```

### 4. **UI Display** (`src/components/ContractAnalysis.tsx`)

The Review tab now displays parsed review issues with structured formatting:

```tsx
{contract.hasReview && contract.reviewIssues && contract.reviewIssues.length > 0 ? (
  <div className="space-y-4">
    {contract.reviewIssues.map((reviewItem, index) => (
      <div key={index} className="bg-white rounded-2xl border p-6 shadow-sm">
        <div className="flex items-start gap-3 mb-4">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <div className="flex-1">
            <h4 className="text-base font-medium text-stone-900 mb-2">
              {reviewItem.section}
            </h4>

            {/* Issue */}
            <div className="mb-3">
              <p className="text-xs font-medium text-red-700 mb-1">
                ⚠️ Issue
              </p>
              <p className="text-sm text-stone-700">
                {reviewItem.issue}
              </p>
            </div>

            {/* Recommendation */}
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-3">
              <p className="text-xs font-medium text-teal-900 mb-1">
                💡 Recommendation
              </p>
              <p className="text-sm text-teal-800">
                {reviewItem.recommendation}
              </p>
            </div>
          </div>
        </div>
      </div>
    ))}
  </div>
) : (
  /* Show "Generate Review" button if review not yet generated */
)}
```

## How It Works

1. **Review Generation Flow:**

   ```
   User clicks "Generate Review"
   → Backend returns analysis with review data
   → Frontend receives review (string format)
   → parseReviewIssues() extracts structured data
   → Both raw and parsed data stored in contract
   → UI displays parsed review issues
   ```

2. **Data Storage:**

   - `rawReview`: The original string from backend
   - `reviewIssues`: Array of { section, issue, recommendation } objects
   - `hasReview`: Boolean flag indicating review is available

3. **Display Logic:**
   - If `reviewIssues` exists and has items → Show formatted review issues
   - If `hasReview` is true but no `reviewIssues` → Show "Generate Review" button
   - Otherwise → Show locked preview with unlock prompt

## Backend Response Format

The backend should return reviews in this format:

```
[Engagement / Contractor Status], [The contract designates the client as a 'Tutor (Contractor)'...], [Consider clarifying the true nature of the relationship...];;
[Remuneration Details], [While hourly rates are provided, there is no mention...], [Consider including a clear statement on the gross monthly pay...];;
[Overtime Pay], [There is no mention of overtime pay...], [Consider clarifying the company's policy on overtime...];;
```

### Format Structure:

- `[Section Name]` - The area of concern or topic
- `[Issue Description]` - What the problem or concern is
- `[Recommendation]` - What action should be taken
- `;;` - Separator between review items

## UI Features

1. **Structured Display:**

   - Clear section headers
   - Color-coded issue warnings (red)
   - Highlighted recommendations (teal background)

2. **Visual Hierarchy:**

   - AlertCircle icon for each issue
   - Section title in bold
   - Issue and recommendation clearly separated

3. **User-Friendly:**
   - Scrollable list of all issues
   - Each issue in its own card
   - Consistent spacing and styling

## Benefits

1. **Clear Structure:** Issues and recommendations are separated for easy understanding
2. **Visual Clarity:** Color coding helps users quickly identify problems and solutions
3. **Scalable:** Easy to add additional fields (severity levels, categories, etc.)
4. **Professional:** Clean, modern design that matches the rest of the application
5. **Backward Compatible:** Falls back to "Generate Review" button if parsing fails

## Future Enhancements

- Add severity levels (low, medium, high) to issues
- Filter/sort issues by severity or category
- Export review to PDF or other formats
- Add issue-specific actions (mark as resolved, add notes)
- Comparison view showing issues across multiple contracts
- Summary dashboard showing common issues across all contracts
