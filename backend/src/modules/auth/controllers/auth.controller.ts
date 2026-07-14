import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { IpAddress } from '@/common/decorators/ip-address.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { UserAgent } from '@/common/decorators/user-agent.decorator';
import { JwtAuthGuard } from '@/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../types/auth.types';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { GoogleLoginDto } from '../dto/google-login.dto';
import { LoginDto } from '../dto/login.dto';
import { LogoutDto } from '../dto/logout.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { RegisterDto } from '../dto/register.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { SendOtpDto } from '../dto/send-otp.dto';
import { TokenDto } from '../dto/token.dto';
import { VerifyOtpDto } from '../dto/verify-otp.dto';
import { AuthService } from '../services/auth.service';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a student account with email and password' })
  async register(
    @Body() dto: RegisterDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.authService.register(dto, { ipAddress, userAgent });
  }

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Login with email and password' })
  async login(
    @Body() dto: LoginDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.authService.login(dto, { ipAddress, userAgent });
  }

  @Public()
  @Post('google')
  @ApiOperation({ summary: 'Login or register with Google OAuth ID token' })
  async googleLogin(
    @Body() dto: GoogleLoginDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.authService.googleLogin(dto, { ipAddress, userAgent });
  }

  @Public()
  @Post('send-otp')
  @ApiOperation({ summary: 'Send email OTP' })
  async sendOtp(@Body() dto: SendOtpDto): Promise<Record<string, unknown>> {
    return this.authService.sendOtp(dto);
  }

  @Public()
  @Post('verify-otp')
  @ApiOperation({ summary: 'Verify email OTP' })
  async verifyOtp(@Body() dto: VerifyOtpDto): Promise<Record<string, unknown>> {
    return this.authService.verifyOtp(dto);
  }

  @Public()
  @Post('verify-email')
  @ApiOperation({ summary: 'Verify account email using verification token' })
  async verifyEmail(@Body() dto: TokenDto): Promise<{ verified: true }> {
    return this.authService.verifyEmail(dto.token);
  }

  @Public()
  @Post('forgot-password')
  @ApiOperation({ summary: 'Create password reset token and send reset email' })
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<Record<string, unknown>> {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password using reset token' })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<{ reset: true }> {
    return this.authService.resetPassword(dto);
  }

  @Public()
  @Post('refresh')
  @ApiOperation({ summary: 'Rotate refresh token and issue a new token pair' })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<Record<string, unknown>> {
    return this.authService.refresh(dto.refreshToken, { ipAddress, userAgent });
  }

  @Post('logout')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Logout from the current session' })
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: LogoutDto,
    @IpAddress() ipAddress: string,
    @UserAgent() userAgent: string,
  ): Promise<{ loggedOut: true }> {
    return this.authService.logout({
      user,
      refreshToken: dto.refreshToken,
      ipAddress,
      userAgent,
    });
  }

  @Post('logout-all')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Logout from all sessions' })
  async logoutAll(@CurrentUser() user: AuthenticatedUser): Promise<{ loggedOutAll: true }> {
    return this.authService.logoutAll(user);
  }

  @Get('sessions')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List active sessions for current user' })
  async listSessions(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>[]> {
    return this.authService.listSessions(user.id);
  }

  @Delete('sessions/:sessionId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Revoke a specific session for current user' })
  async revokeSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('sessionId') sessionId: string,
  ): Promise<{ revoked: true }> {
    return this.authService.revokeSession({ userId: user.id, sessionId });
  }
}
