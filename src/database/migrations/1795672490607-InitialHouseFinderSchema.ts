import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialHouseFinderSchema1795672490607 implements MigrationInterface {
  name = 'InitialHouseFinderSchema1795672490607';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`Location\` (\`LocationID\` int NOT NULL AUTO_INCREMENT, \`Province\` varchar(100) NOT NULL, \`City\` varchar(100) NOT NULL, \`Barangay\` varchar(100) NOT NULL, \`StreetAddress\` varchar(255) NOT NULL, \`Latitude\` decimal(10,7) NOT NULL, \`Longitude\` decimal(10,7) NOT NULL, PRIMARY KEY (\`LocationID\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`Property_Image\` (\`ImageID\` int NOT NULL AUTO_INCREMENT, \`ImageURL\` varchar(2048) NOT NULL, \`DateUploaded\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`PropertyID\` int NOT NULL, PRIMARY KEY (\`ImageID\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`User\` (\`UserID\` int NOT NULL AUTO_INCREMENT, \`FirstName\` varchar(100) NOT NULL, \`LastName\` varchar(100) NOT NULL, \`Email\` varchar(254) NOT NULL, \`PasswordHash\` varchar(255) NOT NULL, \`PhoneNumber\` varchar(30) NOT NULL, \`UserRole\` varchar(30) NOT NULL, \`DateRegistered\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_2f56f7040c2b05fc8f08a113f7\` (\`Email\`), PRIMARY KEY (\`UserID\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`Property\` (\`PropertyID\` int NOT NULL AUTO_INCREMENT, \`PropertyTitle\` varchar(255) NOT NULL, \`Description\` text NOT NULL, \`PropertyType\` varchar(100) NOT NULL, \`Price\` decimal(12,2) NOT NULL, \`Bedrooms\` int NOT NULL, \`Bathrooms\` int NOT NULL, \`LotArea\` decimal(12,2) NOT NULL, \`PropertyStatus\` varchar(50) NOT NULL, \`DatePosted\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`UserID\` int NOT NULL, \`LocationID\` int NOT NULL, PRIMARY KEY (\`PropertyID\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`Inquiry\` (\`InquiryID\` int NOT NULL AUTO_INCREMENT, \`Message\` text NOT NULL, \`InquiryDate\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`InquiryStatus\` varchar(50) NOT NULL, \`PropertyID\` int NOT NULL, \`BuyerID\` int NOT NULL, PRIMARY KEY (\`InquiryID\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`Property_Image\` ADD CONSTRAINT \`FK_ba1edb6970d569a73dceadedc92\` FOREIGN KEY (\`PropertyID\`) REFERENCES \`Property\`(\`PropertyID\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`Property\` ADD CONSTRAINT \`FK_978f5499d010039f41b0138014f\` FOREIGN KEY (\`UserID\`) REFERENCES \`User\`(\`UserID\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`Property\` ADD CONSTRAINT \`FK_1330d4d96538145c28b96ec58b5\` FOREIGN KEY (\`LocationID\`) REFERENCES \`Location\`(\`LocationID\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`Inquiry\` ADD CONSTRAINT \`FK_9903957ac31b3596578a064d1dd\` FOREIGN KEY (\`PropertyID\`) REFERENCES \`Property\`(\`PropertyID\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`Inquiry\` ADD CONSTRAINT \`FK_6a0bc9ad72196f7b6aa3eae3f77\` FOREIGN KEY (\`BuyerID\`) REFERENCES \`User\`(\`UserID\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`Inquiry\` DROP FOREIGN KEY \`FK_6a0bc9ad72196f7b6aa3eae3f77\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`Inquiry\` DROP FOREIGN KEY \`FK_9903957ac31b3596578a064d1dd\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`Property\` DROP FOREIGN KEY \`FK_1330d4d96538145c28b96ec58b5\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`Property\` DROP FOREIGN KEY \`FK_978f5499d010039f41b0138014f\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`Property_Image\` DROP FOREIGN KEY \`FK_ba1edb6970d569a73dceadedc92\``,
    );
    await queryRunner.query(`DROP TABLE \`Inquiry\``);
    await queryRunner.query(`DROP TABLE \`Property\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_2f56f7040c2b05fc8f08a113f7\` ON \`User\``,
    );
    await queryRunner.query(`DROP TABLE \`User\``);
    await queryRunner.query(`DROP TABLE \`Property_Image\``);
    await queryRunner.query(`DROP TABLE \`Location\``);
  }
}
