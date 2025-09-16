import { generateAccessToken, generateRefreshToken } from "./../utils/jwt";
import bcrypt from "bcryptjs";
import { UserRepository } from "./../repositories/user.repository";

export class AuthService {
  private userRepository = new UserRepository();

  async register(email: string, password: string, name?: string) {
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new Error("User already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await this.userRepository.create({
      email,
      password: hashedPassword,
      name,
    });

    const payload = { userId: user.id, email: user.email };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return { user: { id: user.id, email: user.email, name: user.name }, accessToken, refreshToken };
  }

  async login(email: string, password: string) {
    const user = await this.userRepository.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new Error("Invalid credentials");
    }

    const payload = { userId: user.id, email: user.email };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return { user: { id: user.id, email: user.email, name: user.name }, accessToken, refreshToken };
  }
}
