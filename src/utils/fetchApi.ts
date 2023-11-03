import axios from 'axios';

export const getApi = async (url: string) => {
  return await axios
    .get(url, {
      headers: {
        Authorization: `Bearer ${process.env.ACCESS_TOKEN}`,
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
