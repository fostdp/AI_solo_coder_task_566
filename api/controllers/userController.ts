import { Request, Response } from 'express';
import { db } from '../db-local';

export const getProfile = async (_req: Request, res: Response): Promise<void> => {
  try {
    const user = db.getUser();
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error getting profile:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user profile'
    });
  }
};

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, height, weight, preferredSampleRate } = req.body;
    const user = db.updateUser({
      name,
      height,
      weight,
      preferredSampleRate
    });
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user profile'
    });
  }
};
