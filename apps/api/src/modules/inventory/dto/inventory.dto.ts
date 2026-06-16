import { MetalType, Purity } from '@prisma/client';
import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateInventoryDto {
  @ApiProperty() @IsString() sku!: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() categoryId?: string;
  @ApiProperty({ enum: MetalType }) @IsEnum(MetalType) metalType!: MetalType;
  @ApiProperty({ enum: Purity }) @IsEnum(Purity) purity!: Purity;
  @ApiProperty() @Type(() => Number) @IsNumber() @Min(0) grossWeight!: number;
  @ApiProperty() @Type(() => Number) @IsNumber() @Min(0) netWeight!: number;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() @IsNumber() stoneWeight?: number;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() @IsNumber() makingCharge?: number;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() @IsNumber() stoneCharge?: number;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() @IsNumber() costPrice?: number;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() @IsNumber() sellingPrice?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() barcode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() huid?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() imageUrl?: string;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() @IsNumber() quantity?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() hsnCode?: string;
}

export class UpdateInventoryDto extends CreateInventoryDto {}
