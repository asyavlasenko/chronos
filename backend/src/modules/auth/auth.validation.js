import Joi from 'joi';
import { email, login, password, timezone } from '../../utils/validation.js';

const identifier = () => Joi.string().trim().lowercase().max(254).label('Логін або email');
const ONE_IDENTIFIER = 'Вкажи логін або email';

export const registerSchema = Joi.object({
  login: login().required(),
  email: email().required(),
  password: password().required(),
  name: Joi.string().trim().min(2).max(80).required().label('Ім’я'),
  country: Joi.string().trim().uppercase().length(2).label('Країна'),
  timezone: timezone(),
  next: Joi.string()
    .pattern(/^\/(?!\/)\S*$/)
    .max(300)
    .label('Адреса повернення'),
});

export const verifyEmailSchema = Joi.object({
  token: Joi.string().hex().length(64).required().label('Токен'),
});

export const resendVerificationSchema = Joi.object({
  email: email(),
  login: identifier(),
  password: Joi.string().max(128).label('Пароль'),
})
  .xor('email', 'login')
  .messages({ 'object.missing': ONE_IDENTIFIER, 'object.xor': ONE_IDENTIFIER });

export const loginSchema = Joi.object({
  email: email(),
  login: identifier(),
  password: Joi.string().max(128).required().label('Пароль'),
  remember: Joi.boolean().default(true).label('Запам’ятати мене'),
})
  .xor('email', 'login')
  .messages({ 'object.missing': ONE_IDENTIFIER, 'object.xor': ONE_IDENTIFIER });

export const passwordResetRequestSchema = Joi.object({
  email: email().required(),
});

export const passwordResetConfirmSchema = Joi.object({
  token: Joi.string().hex().length(64).required().label('Токен'),
  password: password().required(),
});
