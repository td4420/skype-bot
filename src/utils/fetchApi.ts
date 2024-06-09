import axios from 'axios';

/**
 * Method fetch api
 *
 * @param {string} url
 * @param {string} token
 * @returns
 */
export const getApi = async (url: string, token: string) => {
  return await axios
    .get(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    })
    .then(response => {
      return {
        success: true,
        data: response.data,
      };
    })
    .catch(error => {
      return {
        success: false,
        data: error,
      };
    });
};

export const postApi = async (url: string, data: any, token: string) => {
  return await axios
    .post(url, data, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    })
    .then(response => {
      return {
        success: true,
        data: response.data,
      };
    })
    .catch(error => {
      console.log(error);
      return {
        success: false,
        data: error,
      };
    });
};
