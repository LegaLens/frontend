// Contract parsing utilities

export interface ParsedContract {
  [key: string]: string;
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
