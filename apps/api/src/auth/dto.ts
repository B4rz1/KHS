import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches, MinLength } from 'class-validator';

export class RequestOtpDto {
  @ApiProperty({ example: '1979 4832 0177 65', description: 'National ID number or phone number (+964...)' })
  @IsString()
  @MinLength(6)
  identifier: string;
}

export class VerifyOtpDto extends RequestOtpDto {
  @ApiProperty({ example: '123456' })
  @Matches(/^\d{6}$/)
  code: string;
}

export class ClinicianLoginDto {
  @ApiProperty({ example: 'KRG-MD-20417' })
  @IsString()
  @MinLength(3)
  licenceNumber: string;

  @ApiProperty({ example: 'khs-demo' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ example: '123456', description: 'Authenticator app code' })
  @Matches(/^\d{6}$/)
  code: string;
}

export class RefreshDto {
  @ApiProperty()
  @IsString()
  @Length(20, 200)
  refreshToken: string;
}
