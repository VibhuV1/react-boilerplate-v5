/** Thrown for responses outside the 200 range. */
export class ResponseError extends Error {
  response: Response;

  constructor(response: Response) {
    super(response.statusText);
    this.response = response;
  }
}

/**
 * Parses the JSON returned by a network request
 *
 * @param response A response from a network request
 *
 * @return The parsed JSON from the request
 */
function parseJSON(response: Response) {
  if (response.status === 204 || response.status === 205) {
    return null;
  }
  return response.json();
}

/**
 * Checks if a network request came back fine, and throws an error if not
 *
 * @param response A response from a network request
 *
 * @return Returns either the response, or throws an error
 */
function checkStatus(response: Response) {
  if (response.status >= 200 && response.status < 300) {
    return response;
  }

  throw new ResponseError(response);
}

/**
 * Requests a URL, returning a promise
 *
 * @param url The URL we want to request
 * @param [options] The options we want to pass to "fetch"
 *
 * @return The response data
 */
export default async function request(url: string, options?: RequestInit) {
  const fetchResponse = await fetch(url, options);
  const response = await checkStatus(fetchResponse);
  return parseJSON(response);
}
