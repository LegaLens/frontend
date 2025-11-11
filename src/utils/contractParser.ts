// Contract parsing utilities

export interface ParsedContract {
  [key: string]: string;
}

export interface ReviewItem {
  section: string;
  issue: string;
  recommendation: string;
}

/**
 * Parses a contract string formatted with sections delimited by ';;'
 * Each section has a key in square brackets followed by a comma and value
 * @param input - The raw contract string to parse
 * @returns ParsedContract object with key-value pairs
 */
export function parseContractString(input: string): ParsedContract {
  const result: ParsedContract = {};

  // Split by the delimiter ';;'
  const segments = input.split(';;');

  for (const segment of segments) {
    const trimmedSegment = segment.trim();
    if (!trimmedSegment) continue;

    // Extract key within square brackets using regex
    const keyMatch = trimmedSegment.match(/^\[([^\]]+)\],\s*/);
    if (!keyMatch || !keyMatch[1]) continue;

    // keyMatch[1] contains the text inside the brackets (without the brackets)
    const key = keyMatch[1];
    const valueStart = keyMatch[0].length;
    let valuePart = trimmedSegment.substring(valueStart);

    // Remove surrounding single quotes from the value
    if (valuePart.startsWith("'") && valuePart.endsWith("'")) {
      valuePart = valuePart.substring(1, valuePart.length - 1);
    }

    // Remove square brackets from the value if they exist
    valuePart = valuePart.replace(/\[/g, '').replace(/\]/g, '');

    result[key] = valuePart;
  }

  return result;
}

/**
 * Parses a contract review string into an array of review items
 * Expected format: sections delimited by ';;' with each section containing
 * [Section Name], [Issue], [Recommendation]
 * @param input - The raw review string to parse
 * @returns Array of ReviewItem objects
 */
export function parseContractReview(input: string): ReviewItem[] {
  const result: ReviewItem[] = [];

  if (!input || typeof input !== 'string') {
    return result;
  }

  // Remove escaped quotes at the beginning and end if present
  let cleanInput = input.trim();
  if (cleanInput.startsWith('\\"') && cleanInput.endsWith('\\"')) {
    cleanInput = cleanInput.slice(2, -2);
  } else if (cleanInput.startsWith('"') && cleanInput.endsWith('"')) {
    cleanInput = cleanInput.slice(1, -1);
  }

  // Split by the main delimiter ';;'
  const sections = cleanInput.split(';;');

  for (const section of sections) {
    const trimmedSection = section.trim();
    if (!trimmedSection) continue;

    // Split by commas to get the three parts: [section], [issue], [recommendation]
    const parts = trimmedSection
      .split('], [')
      .map((part) => part.replace(/^\[|\]$/g, '').trim());

    if (parts.length >= 3 && parts[0] && parts[1] && parts[2]) {
      result.push({
        section: parts[0],
        issue: parts[1],
        recommendation: parts[2],
      });
    }
  }

  return result;
}
