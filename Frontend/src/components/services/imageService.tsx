import axios from 'axios';

const tokenHeader = () => ({
  'x-access-token': JSON.parse(localStorage.getItem('token') || '""'),
});

export const uploadProductImages = (
  productIdOrImages: number | FileList,
  suppliedImages?: FileList,
) => {
  const productId = typeof productIdOrImages === "number" ? productIdOrImages : undefined;
  const images = typeof productIdOrImages === "number" ? suppliedImages : productIdOrImages;
  if (!images) throw new Error("Select at least one image");
  const formData = new FormData();
  if (productId !== undefined) formData.append("productId", String(productId));
  Array.from(images).forEach(image => {
    formData.append('images', image);
  });
  return axios.post('/api/uploadMultipleImages', formData, {
    headers: tokenHeader(),
  });
};



  export const uploadProductImage = (image: File) => {
    const formData = new FormData();
    formData.append('image', image);
  
      return axios.post('/api/uploadSingleImage', formData, {
      headers: {
        ...tokenHeader(),
      }
    }).then(response => {
      return response.data.url; // Assuming the response contains the URL of the uploaded image
    }).catch(error => {
      console.error('Error uploading image:', error);
      throw new Error('Failed to upload image');
    });
  };
  



 




export const getAllImages = () => {
  return axios.get('/api/getAllImages', { headers: tokenHeader() });
};

export const deleteImage = (id: string) => {
  return axios.delete(`/api/deleteImage/${id}`, { headers: tokenHeader() });
};
//fetchImages
export const fetchImages = async () => {
  try {
    const response = await axios.get('/api/getAllImages', { headers: tokenHeader() });

    console.log(response.data);
    return response.data;
  } catch (error) {
    throw new Error('Error fetching images');
  }
};
