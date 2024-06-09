#!/bin/bash

# Retrieve the app password and username from environment variables
USERNAME=$1
APP_PASSWORD=$2
WORKSPACE=$3
REPOSITORY=$4

# Form the repository URL with the app password
REPO_URL="https://${USERNAME}:${APP_PASSWORD}@bitbucket.org/${WORKSPACE}/${REPOSITORY}.git"

# Execute the git clone command
git clone ${REPO_URL}

# Check if the command was successful
if [ $? -ne 0 ]; then
  echo "Error: Git clone failed"
  exit 1
fi
