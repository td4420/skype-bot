import authAdmin from '@/config/firebaseAdmin';
import { HttpException } from '@exceptions/HttpException';
import { RequestWithUser } from '@interfaces/auth.interface';
import { NextFunction, Response } from 'express';

const getAuthorization = (req: RequestWithUser) => {
  return req.cookies['Authorization'] || (req.header('Authorization') ? req.header('Authorization').split('Bearer ')[1] : null);
};

export const AuthMiddleware = async (req: RequestWithUser, res: Response, next: NextFunction) => {
  try {
    const Authorization = getAuthorization(req);
    next();
    // if (Authorization) {
    //   await authAdmin.verifyIdToken(Authorization);
    //   next();
    // } else {
    //   next(new HttpException(404, 'Authentication token missing'));
    // }
  } catch (error) {
    console.log(error);
    next(new HttpException(401, 'Wrong authentication token'));
  }
};
