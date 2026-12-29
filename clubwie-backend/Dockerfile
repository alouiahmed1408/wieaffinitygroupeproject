# Multi-stage build for Render (Java is deployed via Docker on Render).
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/ClubWie-0.0.1-SNAPSHOT.jar app.jar
# Render sets PORT (default 10000); application.properties reads it via ${PORT:8080}.
EXPOSE 10000
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
