package com.ClubWie;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ClubWieApplication {

	public static void main(String[] args) {
		SpringApplication.run(ClubWieApplication.class, args);
	}

}
