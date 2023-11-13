import axios from 'axios';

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
