export interface Project {
  id: string;
  title: string;
  description: string;
  price: number;
  imageName: string;
  imageUrl: string; // URL for the uploaded file on our server
  hasFile: boolean; // flag indicating a project file is attached
  createdAt: number;
}

export interface AdminProject extends Project {
  fileName: string;
  fileUrl: string;
}

export interface Config {
  stripeConfigured: boolean;
  adminConfigured: boolean;
}
