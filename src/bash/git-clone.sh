#!/bin/bash

# Retrieve the app password and username from environment variables
USERNAME=$1
APP_PASSWORD=$2
WORKSPACE=$3
REPOSITORY=$4
FOLDER=$5
REMOTE_URL=$6
BRANCH=$7

# Form the repository URL with the app password
REPO_URL="https://${USERNAME}:${APP_PASSWORD}@bitbucket.org/${WORKSPACE}/${REPOSITORY}.git"

# Execute the git clone command
git clone -b ${BRANCH} ${REPO_URL} ${FOLDER} && cd ${FOLDER} && git remote add cloud ${REMOTE_URL} && git push cloud ${BRANCH} && rm -rf ${FOLDER}

# Check if the command was successful
if [ $? -ne 0 ]; then
  echo "Error: Git clone failed"
  exit 1
fi
